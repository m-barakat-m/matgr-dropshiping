import { isPhone } from "@/features/tracking/model";

export interface Address {
  name: string;
  phone: string;
  countryId: string;
  governorateId: string;
  city: string;
  street: string;
}

export const emptyAddress: Address = { name: "", phone: "", countryId: "", governorateId: "", city: "", street: "" };

export type AddressField = keyof Address;

export const invalidFields = (address: Address): AddressField[] =>
  (Object.keys(emptyAddress) as AddressField[]).filter((field) =>
    field === "phone" ? !isPhone(address.phone) : !address[field].trim(),
  );
