import type { Shipping } from "./model";

export const sampleShipping: Shipping = {
  countries: [
    { countryId: "fa4eaeab-31ad-4f7a-b395-c19d71a2bb7e", price: "70" },
    { countryId: "1bd89943-b221-52a4-8731-e58bd6cc0d13", price: "250" },
  ],
  zones: [
    {
      id: "1",
      countryId: "fa4eaeab-31ad-4f7a-b395-c19d71a2bb7e",
      name: "الدلتا",
      price: "55",
      isActive: true,
      governorateIds: ["9d197d5c-3e00-58e9-b234-6032510e9008", "12c94557-4ca4-5d90-91fc-4941babbf130", "6e9d25aa-0159-5279-b506-e8cd2561bd50"],
    },
    {
      id: "2",
      countryId: "fa4eaeab-31ad-4f7a-b395-c19d71a2bb7e",
      name: "البحر الأحمر",
      price: "95",
      isActive: false,
      governorateIds: ["bacff4f1-14be-5d5c-82f6-4706b80a9fc9"],
    },
  ],
};
