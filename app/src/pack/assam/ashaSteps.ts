import type { Lang } from "@/pack/types";

// docs/02_ASSAM_PACK.md section 9, generated from the doc. English only: the Assamese is "TODO-AS".
export const ashaSteps: Record<"decline" | "voice" | "belowCutoff", Record<Lang, string>[]> = {
  "decline": [
    {
      "as": "TODO-AS",
      "en": "Visit this week and talk with the family."
    },
    {
      "as": "TODO-AS",
      "en": "Ask about falls, medicines, eating, sleep."
    },
    {
      "as": "TODO-AS",
      "en": "Refer to the PHC for review; the record has already been sent."
    }
  ],
  "voice": [
    {
      "as": "TODO-AS",
      "en": "Visit today or tomorrow."
    },
    {
      "as": "TODO-AS",
      "en": "Check for weakness of face or arm, slurred speech, fever."
    },
    {
      "as": "TODO-AS",
      "en": "If present, arrange transport to the PHC now."
    }
  ],
  "belowCutoff": [
    {
      "as": "TODO-AS",
      "en": "Inform the family at the next visit."
    },
    {
      "as": "TODO-AS",
      "en": "Book the PHC memory check."
    }
  ]
};
