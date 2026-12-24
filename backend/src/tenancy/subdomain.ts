const RESERVED = new Set(['www', 'api', 'admin', 'app', 'mail', 'static', 'cdn']);
const LABEL = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;

export const isValidSubdomain = (value: string): boolean => LABEL.test(value) && !RESERVED.has(value);

/** الترويسة اختيارية، ويجب أن تطابق متجر المسار إن وُجدت */
export const tenantMatches = (pathSubdomain: string, header: string | undefined): boolean =>
  header === undefined || header.toLowerCase() === pathSubdomain;
