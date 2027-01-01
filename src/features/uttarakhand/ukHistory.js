// Dates follow the Chief Minister's office roster; the 2016 court-ordered
// interruptions follow the Journal of Parliamentary Information.
export const historySources = {
  archive: 'https://cm.uk.gov.in/former-chief-ministers/',
  current: 'https://cm.uk.gov.in/about-chief-minister/',
  presidentsRule: 'https://sansad.in/uploads/JPI_September_2016_E_a395068168.pdf#page=28',
  affiliations: 'https://en.wikipedia.org/wiki/List_of_chief_ministers_of_Uttarakhand'
};
const t=(name,party,start,end,government,source='archive',note)=>({name,party,start,end,government,source,...(note?{note}:{})});
export const governmentHistory = [
  t('Nityanand Swami','BJP','2000-11-09','2001-10-29','BJP government','archive','First Chief Minister after the creation of Uttaranchal.'),
  t('Bhagat Singh Koshyari','BJP','2001-10-30','2002-03-01','BJP government'),
  t('N. D. Tiwari','INC','2002-03-02','2007-03-07','Congress-led government'),
  t('B. C. Khanduri','BJP','2007-03-07','2009-06-26','BJP-led government'),
  t('Ramesh Pokhriyal Nishank','BJP','2009-06-27','2011-09-10','BJP government'),
  t('B. C. Khanduri','BJP','2011-09-11','2012-03-13','BJP government'),
  t('Vijay Bahuguna','INC','2012-03-13','2014-01-31','Congress-led government'),
  t('Harish Rawat','INC','2014-02-01','2016-03-27','Congress-led government'),
  t('President’s Rule','—','2016-03-27','2016-04-21','Central administration under Article 356','presidentsRule'),
  t('Harish Rawat','INC','2016-04-21','2016-04-22','Congress government briefly restored','presidentsRule','The High Court overturned President’s Rule on 21 April.'),
  t('President’s Rule','—','2016-04-22','2016-05-11','Central administration under Article 356','presidentsRule','Following a Supreme Court stay; revoked after the floor test.'),
  t('Harish Rawat','INC','2016-05-11','2017-03-18','Congress-led government restored','archive'),
  t('Trivendra Singh Rawat','BJP','2017-03-18','2021-03-09','BJP government'),
  t('Tirath Singh Rawat','BJP','2021-03-10','2021-07-04','BJP government'),
  t('Pushkar Singh Dhami','BJP','2021-07-04','2022-03-23','BJP government · first term','current'),
  t('Pushkar Singh Dhami','BJP','2022-03-23',null,'BJP government · second term','current')
];
