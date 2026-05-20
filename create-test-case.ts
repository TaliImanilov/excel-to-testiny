import { createFromRows, Row } from "./testiny-api";

const rows: Row[] = [
  {
    title: 'פריטים מרובים',
    action: 'בהדלקה של ניהול פריטים מרובים',
    expectedResult: null
  },

  {
    title: null,
    action: 'אם יש מסמכים המשוייכים ליותר מאטום אחד',
    expectedResult: 'לא יבצע את השינוי ויקפיץ חלונית עם רשימת המסמכים הבעייתיים.'
  },

  {
    title: null,
    action: null,
    expectedResult: 'יווצר שדה חדש בשם שיוך ל"שם הישות" מסוג טקסט בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: 'יסיר את השדה הישן שיוך ל"שם הישות" כבדיקת מידע בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: 'יעביר את כל הData מהשדה הישן לשדה החדש  בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: ' בספריית המסמכים, השדה לא יתווסף לתצוגת ברירת המחדל  (SystemView)'
  },

  {
    title: null,
    action: 'יצירה/ עריכת פריט חדש בCustomDBs דרך הרשימת SharePoint',
    expectedResult: 'בטופס תהיה אפשרות לבחור אטום שמשוייך לפריט. השדה יוצג עם רשימת כל האטומים'
  },

  {
    title: null,
    action: 'פתיחה של חלון עריכת מאפיינים מחוץ לאפליקציה',
    expectedResult: 'אם הפריט כבר משוייך לאטום, בשדה שיוך ל"שם הישות" יופיע האטום שאליו הפריט משויך'
  },

  {
    title: null,
    action: 'לאחר שמירה',
    expectedResult: ' יוזן לשדה שיוך ל"שם הישות" המזהה של האטום שנבחר'
  },

  {
    title: null,
    action: 'בספריית מסמכים הבסיסית',
    expectedResult: null
  },

  {
    title: null,
    action: 'העלאה/ עריכה של מסמך מתוך מסך אטום',
    expectedResult: 'יופיע בשדה של השיוך טקסט עם שם האטום שישוייך אליו המסמך, עם כפתור "שנה".'
  },

  {
    title: null,
    action: 'לחיצה על "שנה"',
    expectedResult: 'יופיע שדה בחירה עם אפשרות לבחור מהאטומים ברשימת בסיס. לשדה יתווסף שדה נוסף לסינון.'
  },

  {
    title: null,
    action: 'העלאה/עריכה של מסמך לא מתוך מסך אטום',
    expectedResult: 'יופיע ישר השדה select עם האופציה לסינון'
  },

  {
    title: null,
    action: 'שיוך מסמך לאטום',
    expectedResult: 'יש לוודא שמוזן בעמודת "שיוך לאטום" מס" המזהה של האטום'
  },

  {
    title: null,
    action: 'בכיבוי של ניהול פריטים מרובים',
    expectedResult: null
  },

  {
    title: null,
    action: null,
    expectedResult: ' יווצר שדה חדש בשם שיוך ל"שם הישות" מסוג בדיקת מידע לכותרת ברשימת אטומים בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: ' יסיר את השדה הישן שיוך ל"שם הישות" כשורת טקסט  בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: ' יעביר את כל הData מהשדה הישן לשדה החדש.  בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs '
  },

  {
    title: null,
    action: null,
    expectedResult: 'בכלל הרשימות השדה יתווסף גם לתצוגת ברירת מחדל(בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs)'
  },

  {
    title: null,
    action: null,
    expectedResult: 'בספריית מסמכים הבסיסית ובכל רשימות הCustomDBs נראה בעמודת "שיוך לאטום" את שם האטום ולא את המזהה שלו'
  },
];

// (async () => {
//   await createFromRows(rows, 198);
// })();
