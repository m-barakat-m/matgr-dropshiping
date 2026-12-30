import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import {
  formatDecimal,
  type PlatformState,
  type ThemeDefinition,
} from '../admin/platform-state.ts';
import type { Permission } from '../rbac/permissions.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

const TOKEN_KEYS = ['bg', 'surface', 'text', 'text-muted', 'primary', 'on-primary', 'border'] as const;
const NAV_STYLES = ['centered', 'sidebar', 'pill'] as const;
const HERO_STYLES = ['editorial', 'bento', 'split'] as const;
const CARD_STYLES = ['portrait', 'dense', 'soft'] as const;
const AD_PROVIDERS = ['meta', 'tiktok'] as const;
const API_KEY_SCOPES = ['orders:read', 'products:read', 'products:update', 'shipments:write', 'inventory:read'] as const;

function parseThemeDefinition(input: unknown): ThemeDefinition {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalid('definition');
  const obj = input as Body;
  const layout = obj.layout as Body | undefined;
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) throw invalid('definition.layout');
  const nav = layout.nav;
  const hero = layout.hero;
  const card = layout.card;
  if (!NAV_STYLES.includes(nav as ThemeDefinition['layout']['nav'])) throw invalid('definition.layout.nav');
  if (!HERO_STYLES.includes(hero as ThemeDefinition['layout']['hero'])) throw invalid('definition.layout.hero');
  if (!CARD_STYLES.includes(card as ThemeDefinition['layout']['card'])) throw invalid('definition.layout.card');

  const tokens = obj.tokens as Body | undefined;
  if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens)) throw invalid('definition.tokens');
  const parsedTokens: ThemeDefinition['tokens'] = { light: {}, dark: {} };
  for (const mode of ['light', 'dark'] as const) {
    const palette = tokens[mode] as Body | undefined;
    if (!palette || typeof palette !== 'object' || Array.isArray(palette)) throw invalid(`definition.tokens.${mode}`);
    for (const key of TOKEN_KEYS) {
      const value = palette[key];
      if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
        throw invalid(`definition.tokens.${mode}.${key}`);
      }
      parsedTokens[mode][key] = value.toLowerCase();
    }
  }
  return {
    tokens: parsedTokens,
    layout: {
      nav: nav as ThemeDefinition['layout']['nav'],
      hero: hero as ThemeDefinition['layout']['hero'],
      card: card as ThemeDefinition['layout']['card'],
    },
  };
}

interface MarketplaceDeps {
  state: PlatformState;
  storesOfMerchant: (merchantId: string) => readonly { id: string; ownerUserId: string }[];
}

/** سوق القوالب والتكاملات (للتاجر والمتجر) */
export function createMarketplaceRoutes(deps: MarketplaceDeps) {
  const { state, storesOfMerchant } = deps;

  async function handlePublicOrMerchant(
    request: IncomingMessage,
    response: ServerResponse,
    url: URL,
    userId: string,
    userName: string,
    userEmail: string,
    isDemo: boolean,
  ): Promise<boolean> {
    const method = request.method;
    const merchant = state.ensureMerchant(userId, userName, userEmail, isDemo);

    // قائمة القوالب المعتمدة والنشطة
    if (url.pathname === '/v1/themes' && method === 'GET') {
      const purchasedIds = new Set(
        state.purchases.filter((p) => p.merchantId === merchant.id).map((p) => p.themeId),
      );
      const list = state.themes
        .filter((t) => t.status === 'approved' && t.isActive)
        .map((t) => ({
          id: t.slug,
          themeId: t.id,
          slug: t.slug,
          priceEgp: formatDecimal(t.priceMillis, 2),
          owned: t.priceMillis === 0 || t.ownerMerchantId === merchant.id || purchasedIds.has(t.id),
        }));
      send(response, 200, list);
      return true;
    }

    // تقديم قالب جديد لسوق القوالب (app.submit_theme)
    if (url.pathname === '/v1/themes/submissions') {
      if (method === 'GET') {
        const mine = state.themes
          .filter((t) => t.ownerMerchantId === merchant.id)
          .map((t) => ({
            id: t.id,
            slug: t.slug,
            status: t.status,
            priceEgp: formatDecimal(t.priceMillis, 2),
            rejectionReason: t.rejectionReason,
            definition: t.definition,
            createdAt: t.createdAt,
          }));
        send(response, 200, mine);
        return true;
      }
      if (method === 'POST') {
        const body = await readBody(request);
        const slug = text(body, 'slug', 3, 40).trim();
        if (!/^[a-z0-9-]{3,40}$/.test(slug)) throw invalid('slug');
        const definition = parseThemeDefinition(body.definition);
        const existing = state.themes.find((t) => t.slug === slug);
        if (existing) {
          if (existing.ownerMerchantId !== merchant.id || existing.status === 'approved') {
            throw new HttpError(409, 'SLUG_TAKEN');
          }
          existing.definition = definition;
          existing.status = 'pending';
          existing.rejectionReason = null;
          send(response, 201, {
            id: existing.id,
            slug: existing.slug,
            status: existing.status,
            priceEgp: formatDecimal(existing.priceMillis, 2),
            definition: existing.definition,
          });
          return true;
        }
        const created = {
          id: randomUUID(),
          slug,
          version: '1.0.0',
          ownerMerchantId: merchant.id,
          ownerName: merchant.name,
          status: 'pending' as const,
          priceMillis: 0,
          isActive: true,
          definition,
          rejectionReason: null,
          createdAt: new Date().toISOString(),
        };
        state.themes.push(created);
        send(response, 201, {
          id: created.id,
          slug: created.slug,
          status: created.status,
          priceEgp: '0.00',
          definition: created.definition,
        });
        return true;
      }
    }

    // شراء قالب مدفوع من الرصيد الموجب (app.purchase_theme)
    const purchaseMatch = /^\/v1\/themes\/([^/]+)\/purchase$/.exec(url.pathname);
    if (purchaseMatch && method === 'POST') {
      const ref = purchaseMatch[1]!;
      const theme = state.themes.find((t) => t.id === ref || t.slug === ref);
      if (!theme || theme.status !== 'approved' || !theme.isActive || theme.priceMillis <= 0
        || theme.ownerMerchantId === merchant.id) {
        throw new HttpError(409, 'THEME_NOT_FOR_SALE');
      }
      if (state.purchases.some((p) => p.themeId === theme.id && p.merchantId === merchant.id)) {
        throw new HttpError(409, 'THEME_ALREADY_OWNED');
      }
      const wallet = state.ensureWallet(merchant.id);
      if (wallet.balanceMillis < theme.priceMillis) {
        throw new HttpError(409, 'INSUFFICIENT_BALANCE');
      }
      const now = new Date().toISOString();
      wallet.balanceMillis -= theme.priceMillis;
      wallet.updatedAt = now;
      const purchaseId = randomUUID();
      const authorShareMillis = theme.ownerMerchantId
        ? Math.round((theme.priceMillis * state.pricing.themeAuthorPercentHundredths) / 10_000)
        : 0;
      state.purchases.push({
        id: purchaseId,
        merchantId: merchant.id,
        themeId: theme.id,
        amountMillis: theme.priceMillis,
        authorShareMillis,
        createdAt: now,
      });
      wallet.transactions.push({
        id: randomUUID(),
        type: 'theme',
        amount: formatDecimal(theme.priceMillis, 2),
        balanceAfter: formatDecimal(wallet.balanceMillis, 2),
        referenceType: 'theme',
        referenceId: purchaseId,
        createdAt: now,
      });
      if (theme.ownerMerchantId && authorShareMillis > 0) {
        const authorWallet = state.ensureWallet(theme.ownerMerchantId);
        authorWallet.balanceMillis += authorShareMillis;
        authorWallet.updatedAt = now;
        authorWallet.transactions.push({
          id: randomUUID(),
          type: 'theme_sale',
          amount: formatDecimal(authorShareMillis, 2),
          balanceAfter: formatDecimal(authorWallet.balanceMillis, 2),
          referenceType: 'theme',
          referenceId: purchaseId,
          createdAt: now,
        });
        for (const s of storesOfMerchant(theme.ownerMerchantId)) {
          state.pushNotification({
            storeId: s.id,
            userId: s.ownerUserId,
            type: 'theme.sold',
            payload: { themeId: theme.id, slug: theme.slug, shareEgp: formatDecimal(authorShareMillis, 2) },
          });
        }
      }
      send(response, 201, {
        id: purchaseId,
        themeId: theme.id,
        slug: theme.slug,
        amountEgp: formatDecimal(theme.priceMillis, 2),
        balance: formatDecimal(wallet.balanceMillis, 2),
      });
      return true;
    }

    // شركات الشحن ومنصات التكامل النشطة (للقراءة من التاجر)
    if (url.pathname === '/v1/carriers' && method === 'GET') {
      send(response, 200, [...state.carriers.values()].filter((c) => c.isActive));
      return true;
    }
    if (url.pathname === '/v1/external-platforms' && method === 'GET') {
      send(response, 200, [...state.externalPlatforms.values()].filter((p) => p.isActive));
      return true;
    }

    return false;
  }

  /** تكاملات المتجر: بكسل الإعلانات (Meta/TikTok) ومفاتيح API */
  async function handleStore(
    request: IncomingMessage,
    response: ServerResponse,
    storeId: string,
    rest: string[],
    permissions: readonly Permission[],
    actorId: string,
    actorName: string,
  ): Promise<boolean> {
    const method = request.method;

    // 1. بكسل الإعلانات (Meta / TikTok)
    if (rest[0] === 'integrations' && rest[1] === 'ads' && rest.length <= 3) {
      if (method === 'GET' && rest.length === 2) {
        if (!permissions.includes('marketing:manage') && !permissions.includes('settings:read')) {
          throw new HttpError(403, 'FORBIDDEN');
        }
        const items = [...state.adIntegrations.values()]
          .filter((entry) => entry.storeId === storeId)
          .map((entry) => ({
            provider: entry.provider,
            pixelId: entry.pixelId,
            hasAccessToken: entry.accessTokenSealed !== null,
            isActive: entry.isActive,
            updatedAt: entry.updatedAt,
          }));
        send(response, 200, items);
        return true;
      }

      if (method === 'PUT' && rest.length === 3 && rest[2]) {
        if (!permissions.includes('marketing:manage')) throw new HttpError(403, 'FORBIDDEN');
        const provider = rest[2];
        if (!AD_PROVIDERS.includes(provider as 'meta' | 'tiktok')) throw invalid('provider');
        const body = await readBody(request);
        const pixelId = text(body, 'pixelId', 3, 64).trim();
        if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
        const existing = state.adIntegrations.get(`${storeId}:${provider}`);
        const accessToken = body.accessToken === undefined ? undefined : text(body, 'accessToken', 1, 500).trim();
        const accessTokenSealed = accessToken ? state.sealSecret(accessToken) : (existing?.accessTokenSealed ?? null);
        const record = {
          storeId,
          provider: provider as 'meta' | 'tiktok',
          pixelId,
          accessTokenSealed,
          isActive: (body.isActive as boolean | undefined) ?? existing?.isActive ?? true,
          updatedAt: new Date().toISOString(),
        };
        state.adIntegrations.set(`${storeId}:${provider}`, record);
        state.recordAudit({
          storeId,
          actorType: 'user',
          actorId,
          actorName,
          action: 'integration.ad_updated',
          target: provider,
          metadata: { pixelId: record.pixelId, isActive: record.isActive },
        });
        send(response, 200, {
          provider: record.provider,
          pixelId: record.pixelId,
          hasAccessToken: record.accessTokenSealed !== null,
          isActive: record.isActive,
          updatedAt: record.updatedAt,
        });
        return true;
      }

      if (method === 'DELETE' && rest.length === 3 && rest[2]) {
        if (!permissions.includes('marketing:manage')) throw new HttpError(403, 'FORBIDDEN');
        const provider = rest[2];
        if (!AD_PROVIDERS.includes(provider as 'meta' | 'tiktok')) throw invalid('provider');
        if (!state.adIntegrations.delete(`${storeId}:${provider}`)) throw new HttpError(404, 'NOT_FOUND');
        state.recordAudit({
          storeId,
          actorType: 'user',
          actorId,
          actorName,
          action: 'integration.ad_deleted',
          target: provider,
        });
        send(response, 204);
        return true;
      }
    }

    // 2. مفاتيح API للمتجر (store_api_keys)
    if (rest[0] === 'api-keys' && rest.length <= 2) {
      if (method === 'GET' && rest.length === 1) {
        if (!permissions.includes('settings:read') && !permissions.includes('settings:update')) {
          throw new HttpError(403, 'FORBIDDEN');
        }
        const list = [...state.apiKeys.values()]
          .filter((k) => k.storeId === storeId)
          .map((k) => ({
            id: k.id, name: k.name, keyPrefix: k.keyPrefix, scopes: k.scopes,
            createdAt: k.createdAt, revokedAt: k.revokedAt,
          }));
        send(response, 200, list);
        return true;
      }

      if (method === 'POST' && rest.length === 1) {
        if (!permissions.includes('settings:update')) throw new HttpError(403, 'FORBIDDEN');
        const body = await readBody(request);
        const name = text(body, 'name', 2, 80).trim();
        const scopesRaw = body.scopes ?? [];
        if (!Array.isArray(scopesRaw) || !scopesRaw.every((s): s is string => typeof s === 'string' && API_KEY_SCOPES.includes(s as typeof API_KEY_SCOPES[number]))) {
          throw invalid('scopes');
        }
        const rawKey = `mk_${randomBytes(24).toString('hex')}`;
        const record = {
          id: randomUUID(),
          storeId,
          name,
          keyHash: state.hashApiKey(rawKey),
          keyPrefix: rawKey.slice(0, 10),
          scopes: [...new Set(scopesRaw)],
          createdAt: new Date().toISOString(),
          revokedAt: null,
        };
        state.apiKeys.set(record.id, record);
        state.recordAudit({
          storeId,
          actorType: 'user',
          actorId,
          actorName,
          action: 'api_key.created',
          target: record.id,
          metadata: { name: record.name, scopes: record.scopes },
        });
        send(response, 201, {
          id: record.id,
          name: record.name,
          key: rawKey,
          keyPrefix: record.keyPrefix,
          scopes: record.scopes,
          createdAt: record.createdAt,
        });
        return true;
      }

      if (method === 'DELETE' && rest.length === 2 && rest[1]) {
        if (!permissions.includes('settings:update')) throw new HttpError(403, 'FORBIDDEN');
        const record = state.apiKeys.get(rest[1]);
        if (!record || record.storeId !== storeId || record.revokedAt !== null) throw new HttpError(404, 'NOT_FOUND');
        record.revokedAt = new Date().toISOString();
        state.recordAudit({
          storeId,
          actorType: 'user',
          actorId,
          actorName,
          action: 'api_key.revoked',
          target: record.id,
        });
        send(response, 204);
        return true;
      }
    }

    return false;
  }

  return { handlePublicOrMerchant, handleStore };
}
