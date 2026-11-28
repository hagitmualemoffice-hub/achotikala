import {
  Briefcase,
  Building2,
  Car,
  Droplets,
  Flame,
  HeartHandshake,
  Leaf,
  MapPin,
  MessageCircleHeart,
  PenLine,
  Pill,
  type LucideIcon,
} from "lucide-react";

import coffeeFlowers from "@/assets/popup-coffee-flowers.jpg";
import birds from "@/assets/popup-birds.jpg";
import cafeTable from "@/assets/popup-turquoise-coffee.jpg";
import homeSofa from "@/assets/host-coffee-sofa.jpg";
import handsFlowers from "@/assets/liba-hero.jpg";
import seed from "@/assets/fertility-post-seed.jpg";
import drivingPhoto from "@/assets/needs-driving-accompaniment.webp";
import selfEmployedPhoto from "@/assets/needs-business-desk.webp";
import matchmakingPhoto from "@/assets/needs-matchmaking-table.webp";
import medicinePhoto from "@/assets/needs-medicine-care.webp";
import shabbatPhoto from "@/assets/needs-shabbat-table.webp";

export type HomeNeedContact = {
  whatsapp?: string;
  email?: string;
};

export type HomeNeed = {
  id: string;
  /** The woman's need — the card's main title. */
  needTitle: string;
  needDescription: string;
  /** The initiative answering that need. */
  initiative: string;
  cta: string;
  /** Internal route. */
  to?: string;
  /** External link. */
  href?: string;
  contact?: HomeNeedContact;
  icon: LucideIcon;
  image?: string;
  imageAlt?: string;
  popupIntro: string;
  popupParagraphs: string[];
  popupBullets?: string[];
  popupNote?: string;
  /** Featured needs are shown before the "לכל המענים שלנו" expansion. */
  featured: boolean;
};

/** Israeli local number -> international wa.me link. */
export const whatsappUrl = (phone: string) =>
  `https://wa.me/972${phone.replace(/^0/, "").replace(/\D/g, "")}`;

const YOTZOT_LAOR_FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSdCgow53IQwaMYGDKAJD1Cl9mDMGAgS-L8KuPbmgOO6qrreVA/viewform?usp=header";
const SELF_EMPLOYED_FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSeGFIyBwG2Rr2IdxVXEsOjFdNwPLtuc9w6-qkuiMm1yZ0xumQ/viewform?usp=header";
const BAOT_SHABAT_FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSdd1MoWFEUsN4ZCRbDaWw2SaMv_3nCiIK0HmDeTiZR9B0E9zA/viewform?usp=header";
const DRIVING_ACCOMPANIMENT_FORM =
  "https://docs.google.com/spreadsheets/d/1hWf4yIua5LmvA8TgRQnHpm3GVhB8QqLLxwrKLFawEwI/edit?usp=sharing";

export const homeNeeds: HomeNeed[] = [
  {
    id: "consultation-ruachma",
    needTitle: "מתלבטת לגבי שידוך?",
    needDescription:
      "צריכה להתייעץ, לעשות סדר במחשבות או להבין מה נכון לך בתוך עולם השידוכים?",
    initiative: "שעת ייעוץ עם רוחמה זיונס",
    cta: "לתיאום שעת ייעוץ",
    contact: { whatsapp: "0522764629", email: "batelch19@gmail.com" },
    icon: MessageCircleHeart,
    image: coffeeFlowers,
    imageAlt: "ידים מחזיקות זר פרחים יבשים",
    popupIntro:
      "רוחמה זיונס כאן בשבילך, כדי לתת לך מענה מדויק ברגעים של תהייה.",
    popupParagraphs: [
      "המומחיות של רוחמה היא ליווי בתוך תהליך של שידוך, ואפשר להתייעץ איתה גם כשאין הצעה על הפרק. רוחמה חדה, חמה ובעלת יכולת לנתח ולהחזיק מצבים מורכבים.",
    ],
    popupBullets: [
      "שעות הייעוץ הקבועות: ימי ראשון, 18:00–20:00",
      "משך הייעוץ: חצי שעה",
      "עלות: 150 ש״ח",
      "לתיאום יש לפנות לחיה בתאל — וואטסאפ 0522764629 או מייל batelch19@gmail.com",
      "לאחר אישור שעת הייעוץ, יש להעביר את התשלום ישירות לחשבון של רוחמה",
      "ניתן להשתבץ עד שעתיים–שלוש לאחר צאת השבת",
    ],
    featured: true,
  },
  {
    id: "driving-accompaniment",
    needTitle: "יש לך רישיון אבל את חוששת לנהוג?",
    needDescription:
      "רוצה להרגיש בטוחה יותר על הכביש וליהנות מהחופש והעצמאות שבנהיגה?",
    initiative: "אחות לדרך – ליווי בנהיגה",
    cta: "אני רוצה ליווי",
    href: DRIVING_ACCOMPANIMENT_FORM,
    icon: Car,
    image: drivingPhoto,
    imageAlt: "ידיים על ההגה, אור בוקר רך דרך השמשה",
    popupIntro: "ליווי בנהיגה נועד להחזיר לך ביטחון על הכביש, בקצב שלך.",
    popupParagraphs: [
      "מגיעים איתך לנהוג במצבים שבהם את פחות בנוחה, עד שהכביש הופך ממאיים למובן מאליו.",
    ],
    featured: true,
  },
  {
    id: "medicine-fridge",
    needTitle: "זקוקה לתרופות לשימור פוריות?",
    needDescription:
      "מחפשת דרך להקל על ההוצאות הכרוכות בתהליך, או שיש לך תרופות שנותרו ללא שימוש?",
    initiative: "מקרר התרופות השיתופי",
    cta: "לבדיקת האפשרויות",
    to: "/medicine-fridge",
    icon: Pill,
    image: medicinePhoto,
    imageAlt: "נרתיק קירור ואריזות תרופות לצד פרחים ורודים",
    popupIntro:
      "מקרר התרופות השיתופי מחבר בין נשים שיש להן תרופות לשימור פוריות שלא בשימוש, לנשים שצריכות אותן.",
    popupParagraphs: [
      "המטרה היא להקל על ההוצאות הכרוכות בתהליך, ולתת מענה לשני הצדדים: למי שרוצה להעביר הלאה, ולמי שמחפשת דרך להקל על עצמה.",
    ],
    popupNote:
      "הסיוע כפוף להנחיות רפואיות ולתנאי האחסון והבטיחות הנדרשים.",
    featured: true,
  },
  {
    id: "writing-group",
    needTitle: "רוצה לתת מקום לקול שלך?",
    needDescription:
      "אוהבת לכתוב, רוצה להביע את עצמך ומחפשת מרחב שבו תוכלי ליצור ולשתף?",
    initiative: "יוצאות לאור – קבוצת הכתיבה של אחותי כלה",
    cta: "אני רוצה לכתוב",
    href: YOTZOT_LAOR_FORM,
    icon: PenLine,
    image: birds,
    imageAlt: "ציפורים על ענפים בפורחים",
    popupIntro: "יוצאות לאור היא קבוצת הכתיבה היצירתית של אחותי כלה.",
    popupParagraphs: [
      "אתגרי כתיבה דו שבועיים, סדנאות מקצועיות, תערוכות ומרחב וירטואלי — מקום שבו המילים שלך נפגשות עם קוראות אמיתיות.",
    ],
    featured: true,
  },
  {
    id: "baar",
    needTitle: "מחפשת הצעות שידוך שמתאימות לך?",
    needDescription:
      "רוצה להרחיב את מעגל ההצעות שלך ולהגיע להזדמנויות חדשות דרך נשים שמכירות אותך?",
    initiative: "הבאר – קהילת השידוכים",
    cta: "הצטרפי לבאר",
    to: "/liba/baar",
    icon: Droplets,
    image: matchmakingPhoto,
    imageAlt: "שולחן זוגי עם שתי כוסות ופרחים ורודים, ללא אנשים",
    popupIntro:
      "הבאר היא קהילת השידוכים של אחותי כלה — מקום שבו נשים מכירות, מביאות הצעות ומחזיקות זו את זו בתהליך.",
    popupParagraphs: [
      "ככל שמעגל הנשים שמכירות אותך רחב יותר, כך ההזדמנויות שמגיעות אלייך מגוונות ומדויקות יותר.",
    ],
    featured: true,
  },
  {
    id: "liba",
    needTitle: "מתגעגעת לשיחה אמיתית?",
    needDescription:
      "רוצה לדבר על מה שמעסיק אותך באמת, להרגיש מובנת ולהיות בלי שתצטרכי להסביר את עצמך כל הזמן?",
    initiative: "ליבה – מרחב להיות, לדבר ולהרגיש",
    cta: "הצטרפי לליבה",
    to: "/liba",
    icon: HeartHandshake,
    image: handsFlowers,
    imageAlt: "ידים מחזיקות פרחים",
    popupIntro: "ליבה הוא המרחב של אחותי כלה — להיות, לדבר ולהרגיש.",
    popupParagraphs: [
      "כאן אפשר פשוט להיות: לכתוב מה שעל הלב, לקרוא מה נשים אחרות כותבות, ולמצוא שיחה שמכירה את השפה שלך.",
    ],
    featured: true,
  },
  {
    id: "places",
    needTitle: "לא יודעת איפה להיפגש לדייט?",
    needDescription:
      "מחפשת מקום נעים, מתאים ונוח לפגישה, בלי לבזבז זמן על חיפושים?",
    initiative: "ליד הבאר – מאגר מקומות לדייטים",
    cta: "מצאי מקום לדייט",
    to: "/liba/mekomot",
    icon: MapPin,
    image: cafeTable,
    imageAlt: "שולחן עגול עם כוס קפה בסלון",
    popupIntro:
      "ליד הבאר הוא מאגר מקומות לדייטים שנבנה מתוך החוויות של הנשים בקהילה.",
    popupParagraphs: [
      "מקומות שכבר נבדקו בשטח — נוחים, נעימים ומתאימים לפגישה ראשונה או לעוד ערב ביחד.",
    ],
    featured: false,
  },
  {
    id: "self-employed",
    needTitle: "יש לך עסק ואת רוצה לצמוח?",
    needDescription:
      "להיות רווקה וגם בעלת עסק זה לא תמיד פשוט. מחפשת שותפות לדרך, נשים לחשוב איתן, להתייעץ איתן ולקדם את העסק שלך?",
    initiative: "רווקה עצמאית – קהילת בעלות עסקים",
    cta: "הצטרפי לקהילת העצמאיות",
    href: SELF_EMPLOYED_FORM,
    icon: Briefcase,
    image: selfEmployedPhoto,
    imageAlt: "שולחן עבודה עם מחשב, מחברת ופרחים ורודים, ללא אנשים",
    popupIntro: "רווקה עצמאית היא קהילה של בעלות עסקים מתוך אחותי כלה.",
    popupParagraphs: [
      "קהילה, סדנאות, הרצאות מקצועיות וועדות עבודה — מקום לחשוב בו בקול, להתייעץ ולקדם.",
    ],
    featured: false,
  },
  {
    id: "baot-shabat",
    needTitle: "רוצה להתחבר לשבת כאן ועכשיו?",
    needDescription:
      "מחפשת רגע של עומק, לימוד וחיבור לפרשת השבוע, מתוך החיים שלך כפי שהם היום?",
    initiative: "באות שבת – קבוצת לימוד פרשת השבוע",
    cta: "הצטרפי לבאות שבת",
    href: BAOT_SHABAT_FORM,
    icon: Flame,
    image: shabbatPhoto,
    imageAlt: "שולחן שבת עם חלות, נרות, גביע ופרחים",
    popupIntro: "באות שבת היא קבוצת חיבור לעצמינו ולשבת, דרך פרשת השבוע.",
    popupParagraphs: [
      "מייל עדכון שבועי, קבוצת שיתופים וקליגרפיה יצירתית — רגע של עומק שנכנס לתוך השבוע.",
    ],
    featured: false,
  },
  {
    id: "apartments",
    needTitle: "מחפשת דירה או שותפה?",
    needDescription:
      "רוצה למצוא מקום מגורים שמתאים לך ושותפות שנמצאות בשלב חיים דומה לשלך?",
    initiative: "לוח הדירות של אחותי כלה",
    cta: "ללוח הדירות",
    to: "/liba/dirot",
    icon: Building2,
    image: homeSofa,
    imageAlt: "סלון ביתי עם ספה וכוס קפה",
    popupIntro:
      "לוח הדירות מציג חיפושי דירה ושותפות ודירות שנפתחות, מתוך הקהילה.",
    popupParagraphs: [
      "כאן אפשר לחפש בעצמך, וגם לפרסם חיפוש כדי להגיע לשותפות שכבר נמצאות כאן.",
    ],
    featured: false,
  },
  {
    id: "fertility-envelope",
    needTitle: "שוקלת או עוברת שימור פוריות?",
    needDescription:
      "מחפשת מידע אמין, תמיכה רגשית ונשים שמבינות את מה שאת עוברת?",
    initiative: "מעטפת שימור הפוריות של אחותי כלה",
    cta: "גלי את המענים שלנו",
    to: "/shimur-poriut",
    icon: Leaf,
    image: seed,
    imageAlt: "יד המחזיקה זרע",
    popupIntro: "מעטפת שימור הפוריות מלווה אותך מהשאלה הראשונה ועד אחרי המעשה.",
    popupParagraphs: [
      "מידע טכני ורגשי, כלים וקהילה — כדי להחליט וללכת קדימה מתוך מקום של הבנה, לא של בדידות.",
    ],
    featured: false,
  },
];

export const featuredHomeNeeds = homeNeeds.filter((need) => need.featured);
export const additionalHomeNeeds = homeNeeds.filter((need) => !need.featured);
