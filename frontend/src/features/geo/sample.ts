import type { Place } from "./api";

/** عينة من data/geo/locations.csv لوضع المعاينة */
export const sampleCountries: Place[] = [
  {
    "id": "fa4eaeab-31ad-4f7a-b395-c19d71a2bb7e",
    "name": {
      "ar": "مصر",
      "en": "Egypt"
    }
  },
  {
    "id": "1bd89943-b221-52a4-8731-e58bd6cc0d13",
    "name": {
      "ar": "السعودية",
      "en": "Saudi Arabia"
    }
  },
  {
    "id": "07364631-546e-5bd2-b9aa-31dd276bb52b",
    "name": {
      "ar": "الإمارات العربية المتحدة",
      "en": "United Arab Emirates"
    }
  }
];

export const sampleGovernorates: Record<string, Place[]> = {
  "fa4eaeab-31ad-4f7a-b395-c19d71a2bb7e": [
    {
      "id": "9d197d5c-3e00-58e9-b234-6032510e9008",
      "name": {
        "ar": "الدقهلية",
        "en": "Dakahlia"
      }
    },
    {
      "id": "bacff4f1-14be-5d5c-82f6-4706b80a9fc9",
      "name": {
        "ar": "البحر الأحمر",
        "en": "Red Sea"
      }
    },
    {
      "id": "12c94557-4ca4-5d90-91fc-4941babbf130",
      "name": {
        "ar": "البحيرة",
        "en": "Beheira"
      }
    },
    {
      "id": "0cb8d9aa-fbba-5328-95f8-02db18c36c8a",
      "name": {
        "ar": "الفيوم",
        "en": "Faiyum"
      }
    },
    {
      "id": "6e9d25aa-0159-5279-b506-e8cd2561bd50",
      "name": {
        "ar": "الغربية",
        "en": "Gharbia"
      }
    },
    {
      "id": "34657cfa-9b4c-5e6f-b203-afcfe1775d77",
      "name": {
        "ar": "الإسكندرية",
        "en": "Alexandria"
      }
    },
    {
      "id": "7dc4ecdc-31ce-5842-94b7-d9c694948184",
      "name": {
        "ar": "الإسماعيلية",
        "en": "Ismailia"
      }
    },
    {
      "id": "7a23428c-c4e8-5fca-9df3-4b64212c90b1",
      "name": {
        "ar": "الجيزة",
        "en": "Giza"
      }
    }
  ],
  "1bd89943-b221-52a4-8731-e58bd6cc0d13": [
    {
      "id": "b5ef322a-5cdf-524e-8f07-62785bde2bd4",
      "name": {
        "ar": "منطقة الرياض",
        "en": "Riyadh Region"
      }
    },
    {
      "id": "aebb87b6-9f7b-530a-8e1a-ba96faef7556",
      "name": {
        "ar": "منطقة مكة المكرمة",
        "en": "Makkah Region"
      }
    },
    {
      "id": "dae981fe-584e-570a-a685-c61109b900d9",
      "name": {
        "ar": "منطقة المدينة المنورة",
        "en": "Al Madinah Region"
      }
    },
    {
      "id": "e78890ac-c2da-589a-a747-0de82050f0fc",
      "name": {
        "ar": "منطقة القصيم",
        "en": "Al-Qassim Region"
      }
    },
    {
      "id": "30db5d66-2931-56af-a9db-32fea01181f4",
      "name": {
        "ar": "المنطقة الشرقية",
        "en": "Eastern Province"
      }
    },
    {
      "id": "d5326f83-0d57-56a6-9c46-2cc937ca1ab0",
      "name": {
        "ar": "منطقة عسير",
        "en": "Asir Region"
      }
    },
    {
      "id": "93954e88-25e9-50a3-ab32-310d3421d4b6",
      "name": {
        "ar": "منطقة تبوك",
        "en": "Tabuk Region"
      }
    },
    {
      "id": "7e5e5dd9-7165-5195-8bc3-f59de39c3e18",
      "name": {
        "ar": "منطقة حائل",
        "en": "Ha'il Region"
      }
    }
  ],
  "07364631-546e-5bd2-b9aa-31dd276bb52b": [
    {
      "id": "c5e0dcd3-a7b1-5f1b-a727-23e09d769e36",
      "name": {
        "ar": "أبوظبي",
        "en": "Abu Dhabi"
      }
    },
    {
      "id": "b4921f6a-d902-552b-9fdb-9dc28261fc00",
      "name": {
        "ar": "دبي",
        "en": "Dubai"
      }
    },
    {
      "id": "c6f9e71d-2e52-5ebb-bb2d-ab78ac484acb",
      "name": {
        "ar": "الشارقة",
        "en": "Sharjah"
      }
    },
    {
      "id": "bae015d0-0b38-5075-b7fd-a4658cf27474",
      "name": {
        "ar": "عجمان",
        "en": "Ajman"
      }
    },
    {
      "id": "6d41e02c-e62e-59fc-85b2-69f4068c3ae8",
      "name": {
        "ar": "أم القيوين",
        "en": "Umm Al Quwain"
      }
    },
    {
      "id": "bf256f38-f652-57b0-bea6-d74216b7281a",
      "name": {
        "ar": "رأس الخيمة",
        "en": "Ras Al Khaimah"
      }
    },
    {
      "id": "af82e9f1-7faa-51d6-8445-b8e9e6f8097d",
      "name": {
        "ar": "الفجيرة",
        "en": "Fujairah"
      }
    }
  ]
};
