export interface PictureCard {
  id: string;
  emoji: string;
  kannada: string;
  transliteration: string;
  english: string;
  category: "needs" | "food" | "family" | "body" | "actions" | "places" | "animals" | "clothes";
}

export const pictureCards: PictureCard[] = [
  // Daily needs
  { id: "p1", emoji: "💧", kannada: "ನೀರು", transliteration: "nīru", english: "Water", category: "needs" },
  { id: "p2", emoji: "🍚", kannada: "ಊಟ", transliteration: "ūṭa", english: "Food", category: "needs" },
  { id: "p3", emoji: "💊", kannada: "ಔಷಧಿ", transliteration: "auṣadhi", english: "Medicine", category: "needs" },
  { id: "p4", emoji: "🛏️", kannada: "ನಿದ್ರೆ", transliteration: "nidre", english: "Sleep", category: "needs" },
  { id: "p5", emoji: "🚽", kannada: "ಶೌಚಾಲಯ", transliteration: "shauchālaya", english: "Toilet", category: "needs" },
  { id: "p6", emoji: "🛁", kannada: "ಸ್ನಾನ", transliteration: "snāna", english: "Bath", category: "needs" },
  { id: "p7", emoji: "🪑", kannada: "ಕುರ್ಚಿ", transliteration: "kurchi", english: "Chair", category: "needs" },
  { id: "p8", emoji: "🩹", kannada: "ನೋವು", transliteration: "nōvu", english: "Pain", category: "needs" },
  { id: "p8a", emoji: "🪥", kannada: "ಹಲ್ಲುಜ್ಜುವಿಕೆ", transliteration: "hallujjuvike", english: "Brush teeth", category: "needs" },
  { id: "p8b", emoji: "🧼", kannada: "ಸಾಬೂನು", transliteration: "sābūnu", english: "Soap", category: "needs" },
  { id: "p8c", emoji: "🧴", kannada: "ಎಣ್ಣೆ", transliteration: "eṇṇe", english: "Oil", category: "needs" },
  { id: "p8d", emoji: "👓", kannada: "ಕನ್ನಡಕ", transliteration: "kannaḍaka", english: "Spectacles", category: "needs" },
  { id: "p8e", emoji: "☂️", kannada: "ಛತ್ರಿ", transliteration: "chatri", english: "Umbrella", category: "needs" },
  { id: "p8f", emoji: "🔑", kannada: "ಬೀಗದ ಕೈ", transliteration: "bīgada kai", english: "Key", category: "needs" },

  // Food
  { id: "p9", emoji: "🥛", kannada: "ಹಾಲು", transliteration: "hālu", english: "Milk", category: "food" },
  { id: "p10", emoji: "☕", kannada: "ಚಹಾ", transliteration: "chahā", english: "Tea", category: "food" },
  { id: "p11", emoji: "🍞", kannada: "ರೊಟ್ಟಿ", transliteration: "roṭṭi", english: "Roti", category: "food" },
  { id: "p12", emoji: "🍌", kannada: "ಬಾಳೆಹಣ್ಣು", transliteration: "bāḷehaṇṇu", english: "Banana", category: "food" },
  { id: "p13", emoji: "🍎", kannada: "ಸೇಬು", transliteration: "sēbu", english: "Apple", category: "food" },
  { id: "p14", emoji: "🥭", kannada: "ಮಾವಿನಹಣ್ಣು", transliteration: "māvinahaṇṇu", english: "Mango", category: "food" },
  { id: "p15", emoji: "🍛", kannada: "ಅನ್ನ", transliteration: "anna", english: "Rice", category: "food" },
  { id: "p16", emoji: "🥗", kannada: "ತರಕಾರಿ", transliteration: "tarakāri", english: "Vegetable", category: "food" },
  { id: "p16a", emoji: "🥥", kannada: "ತೆಂಗಿನಕಾಯಿ", transliteration: "tenginakāyi", english: "Coconut", category: "food" },
  { id: "p16b", emoji: "🍇", kannada: "ದ್ರಾಕ್ಷಿ", transliteration: "drākṣi", english: "Grapes", category: "food" },
  { id: "p16c", emoji: "🍋", kannada: "ನಿಂಬೆಹಣ್ಣು", transliteration: "nimbehaṇṇu", english: "Lemon", category: "food" },
  { id: "p16d", emoji: "🥔", kannada: "ಆಲೂಗಡ್ಡೆ", transliteration: "ālūgaḍḍe", english: "Potato", category: "food" },
  { id: "p16e", emoji: "🧅", kannada: "ಈರುಳ್ಳಿ", transliteration: "īruḷḷi", english: "Onion", category: "food" },
  { id: "p16f", emoji: "🍅", kannada: "ಟೊಮೇಟೊ", transliteration: "ṭomēṭo", english: "Tomato", category: "food" },
  { id: "p16g", emoji: "🥚", kannada: "ಮೊಟ್ಟೆ", transliteration: "moṭṭe", english: "Egg", category: "food" },
  { id: "p16h", emoji: "🍬", kannada: "ಸಿಹಿ", transliteration: "sihi", english: "Sweet", category: "food" },

  // Family
  { id: "p17", emoji: "👩", kannada: "ಅಮ್ಮ", transliteration: "amma", english: "Mother", category: "family" },
  { id: "p18", emoji: "👨", kannada: "ಅಪ್ಪ", transliteration: "appa", english: "Father", category: "family" },
  { id: "p19", emoji: "👵", kannada: "ಅಜ್ಜಿ", transliteration: "ajji", english: "Grandmother", category: "family" },
  { id: "p20", emoji: "👴", kannada: "ಅಜ್ಜ", transliteration: "ajja", english: "Grandfather", category: "family" },
  { id: "p21", emoji: "👦", kannada: "ತಮ್ಮ", transliteration: "tamma", english: "Younger Brother", category: "family" },
  { id: "p22", emoji: "👧", kannada: "ತಂಗಿ", transliteration: "tangi", english: "Younger Sister", category: "family" },
  { id: "p23", emoji: "👨‍⚕️", kannada: "ವೈದ್ಯ", transliteration: "vaidya", english: "Doctor", category: "family" },
  { id: "p24", emoji: "👩‍⚕️", kannada: "ದಾದಿ", transliteration: "dādi", english: "Nurse", category: "family" },
  { id: "p24a", emoji: "👶", kannada: "ಮಗು", transliteration: "magu", english: "Baby", category: "family" },
  { id: "p24b", emoji: "👨‍👩‍👧", kannada: "ಕುಟುಂಬ", transliteration: "kuṭumba", english: "Family", category: "family" },
  { id: "p24c", emoji: "🧑", kannada: "ಸ್ನೇಹಿತ", transliteration: "snēhita", english: "Friend", category: "family" },
  { id: "p24d", emoji: "👨‍🏫", kannada: "ಗುರು", transliteration: "guru", english: "Teacher", category: "family" },

  // Body parts
  { id: "p25", emoji: "👁️", kannada: "ಕಣ್ಣು", transliteration: "kaṇṇu", english: "Eye", category: "body" },
  { id: "p26", emoji: "👂", kannada: "ಕಿವಿ", transliteration: "kivi", english: "Ear", category: "body" },
  { id: "p27", emoji: "👃", kannada: "ಮೂಗು", transliteration: "mūgu", english: "Nose", category: "body" },
  { id: "p28", emoji: "👄", kannada: "ಬಾಯಿ", transliteration: "bāyi", english: "Mouth", category: "body" },
  { id: "p29", emoji: "✋", kannada: "ಕೈ", transliteration: "kai", english: "Hand", category: "body" },
  { id: "p30", emoji: "🦵", kannada: "ಕಾಲು", transliteration: "kālu", english: "Leg", category: "body" },
  { id: "p31", emoji: "🧠", kannada: "ಮೆದುಳು", transliteration: "meduḷu", english: "Brain", category: "body" },
  { id: "p32", emoji: "❤️", kannada: "ಹೃದಯ", transliteration: "hṛdaya", english: "Heart", category: "body" },
  { id: "p32a", emoji: "🦷", kannada: "ಹಲ್ಲು", transliteration: "hallu", english: "Tooth", category: "body" },
  { id: "p32b", emoji: "👅", kannada: "ನಾಲಿಗೆ", transliteration: "nālige", english: "Tongue", category: "body" },
  { id: "p32c", emoji: "🦶", kannada: "ಪಾದ", transliteration: "pāda", english: "Foot", category: "body" },
  { id: "p32d", emoji: "💇", kannada: "ಕೂದಲು", transliteration: "kūdalu", english: "Hair", category: "body" },
  { id: "p32e", emoji: "🖐️", kannada: "ಬೆರಳು", transliteration: "beraḷu", english: "Finger", category: "body" },

  // Actions / feelings
  { id: "p33", emoji: "😊", kannada: "ಸಂತೋಷ", transliteration: "santōsha", english: "Happy", category: "actions" },
  { id: "p34", emoji: "😢", kannada: "ದುಃಖ", transliteration: "duḥkha", english: "Sad", category: "actions" },
  { id: "p35", emoji: "🙏", kannada: "ಧನ್ಯವಾದ", transliteration: "dhanyavāda", english: "Thank you", category: "actions" },
  { id: "p36", emoji: "👋", kannada: "ನಮಸ್ಕಾರ", transliteration: "namaskāra", english: "Hello", category: "actions" },
  { id: "p37", emoji: "✅", kannada: "ಹೌದು", transliteration: "haudu", english: "Yes", category: "actions" },
  { id: "p38", emoji: "❌", kannada: "ಇಲ್ಲ", transliteration: "illa", english: "No", category: "actions" },
  { id: "p39", emoji: "🆘", kannada: "ಸಹಾಯ", transliteration: "sahāya", english: "Help", category: "actions" },
  { id: "p40", emoji: "🤝", kannada: "ಸ್ನೇಹಿತ", transliteration: "snēhita", english: "Friend", category: "actions" },
  { id: "p40a", emoji: "😡", kannada: "ಕೋಪ", transliteration: "kōpa", english: "Angry", category: "actions" },
  { id: "p40b", emoji: "😨", kannada: "ಭಯ", transliteration: "bhaya", english: "Afraid", category: "actions" },
  { id: "p40c", emoji: "🤒", kannada: "ಅನಾರೋಗ್ಯ", transliteration: "anārōgya", english: "Sick", category: "actions" },
  { id: "p40d", emoji: "🚶", kannada: "ನಡೆಯುವುದು", transliteration: "naḍeyuvudu", english: "Walk", category: "actions" },
  { id: "p40e", emoji: "🏃", kannada: "ಓಡುವುದು", transliteration: "ōḍuvudu", english: "Run", category: "actions" },
  { id: "p40f", emoji: "😴", kannada: "ಆಯಾಸ", transliteration: "āyāsa", english: "Tired", category: "actions" },

  // Places
  { id: "p41", emoji: "🏠", kannada: "ಮನೆ", transliteration: "mane", english: "Home", category: "places" },
  { id: "p42", emoji: "🏥", kannada: "ಆಸ್ಪತ್ರೆ", transliteration: "āspatre", english: "Hospital", category: "places" },
  { id: "p43", emoji: "🏫", kannada: "ಶಾಲೆ", transliteration: "shāle", english: "School", category: "places" },
  { id: "p44", emoji: "🛕", kannada: "ದೇವಸ್ಥಾನ", transliteration: "dēvasthāna", english: "Temple", category: "places" },
  { id: "p45", emoji: "🌳", kannada: "ಮರ", transliteration: "mara", english: "Tree", category: "places" },
  { id: "p46", emoji: "🌞", kannada: "ಸೂರ್ಯ", transliteration: "sūrya", english: "Sun", category: "places" },
  { id: "p47", emoji: "🌙", kannada: "ಚಂದ್ರ", transliteration: "chandra", english: "Moon", category: "places" },
  { id: "p48", emoji: "🌧️", kannada: "ಮಳೆ", transliteration: "maḷe", english: "Rain", category: "places" },
  { id: "p48a", emoji: "🏪", kannada: "ಅಂಗಡಿ", transliteration: "angaḍi", english: "Shop", category: "places" },
  { id: "p48b", emoji: "🏞️", kannada: "ಉದ್ಯಾನ", transliteration: "udyāna", english: "Park", category: "places" },
  { id: "p48c", emoji: "🚌", kannada: "ಬಸ್ಸು", transliteration: "bassu", english: "Bus", category: "places" },
  { id: "p48d", emoji: "🚗", kannada: "ಕಾರು", transliteration: "kāru", english: "Car", category: "places" },
  { id: "p48e", emoji: "🌊", kannada: "ಸಮುದ್ರ", transliteration: "samudra", english: "Sea", category: "places" },
  { id: "p48f", emoji: "⭐", kannada: "ನಕ್ಷತ್ರ", transliteration: "nakṣatra", english: "Star", category: "places" },

  // Animals
  { id: "p49", emoji: "🐄", kannada: "ಹಸು", transliteration: "hasu", english: "Cow", category: "animals" },
  { id: "p50", emoji: "🐕", kannada: "ನಾಯಿ", transliteration: "nāyi", english: "Dog", category: "animals" },
  { id: "p51", emoji: "🐈", kannada: "ಬೆಕ್ಕು", transliteration: "bekku", english: "Cat", category: "animals" },
  { id: "p52", emoji: "🐘", kannada: "ಆನೆ", transliteration: "āne", english: "Elephant", category: "animals" },
  { id: "p53", emoji: "🐒", kannada: "ಮಂಗ", transliteration: "manga", english: "Monkey", category: "animals" },
  { id: "p54", emoji: "🐦", kannada: "ಹಕ್ಕಿ", transliteration: "hakki", english: "Bird", category: "animals" },
  { id: "p55", emoji: "🐟", kannada: "ಮೀನು", transliteration: "mīnu", english: "Fish", category: "animals" },
  { id: "p56", emoji: "🐎", kannada: "ಕುದುರೆ", transliteration: "kudure", english: "Horse", category: "animals" },
  { id: "p57", emoji: "🐐", kannada: "ಆಡು", transliteration: "āḍu", english: "Goat", category: "animals" },
  { id: "p58", emoji: "🦁", kannada: "ಸಿಂಹ", transliteration: "siṁha", english: "Lion", category: "animals" },

  // Clothes
  { id: "p59", emoji: "👕", kannada: "ಅಂಗಿ", transliteration: "angi", english: "Shirt", category: "clothes" },
  { id: "p60", emoji: "👖", kannada: "ಪ್ಯಾಂಟ್", transliteration: "pyāṇṭ", english: "Pants", category: "clothes" },
  { id: "p61", emoji: "🥻", kannada: "ಸೀರೆ", transliteration: "sīre", english: "Saree", category: "clothes" },
  { id: "p62", emoji: "🧢", kannada: "ಟೊಪ್ಪಿ", transliteration: "ṭoppi", english: "Cap", category: "clothes" },
  { id: "p63", emoji: "🥿", kannada: "ಚಪ್ಪಲಿ", transliteration: "chappali", english: "Slipper", category: "clothes" },
  { id: "p64", emoji: "👞", kannada: "ಬೂಟು", transliteration: "būṭu", english: "Shoe", category: "clothes" },
  { id: "p65", emoji: "🧣", kannada: "ಶಾಲು", transliteration: "shālu", english: "Shawl", category: "clothes" },
  { id: "p66", emoji: "⌚", kannada: "ಗಡಿಯಾರ", transliteration: "gaḍiyāra", english: "Watch", category: "clothes" },
];

export const cardCategories: { key: PictureCard["category"]; en: string; kn: string; emoji: string }[] = [
  { key: "needs", en: "Daily Needs", kn: "ದೈನಂದಿನ ಅಗತ್ಯಗಳು", emoji: "🆘" },
  { key: "food", en: "Food & Drink", kn: "ಆಹಾರ", emoji: "🍚" },
  { key: "family", en: "Family", kn: "ಕುಟುಂಬ", emoji: "👨‍👩‍👧" },
  { key: "body", en: "Body Parts", kn: "ದೇಹದ ಭಾಗಗಳು", emoji: "👁️" },
  { key: "actions", en: "Feelings & Actions", kn: "ಭಾವನೆಗಳು", emoji: "😊" },
  { key: "places", en: "Places & Nature", kn: "ಸ್ಥಳಗಳು", emoji: "🏠" },
  { key: "animals", en: "Animals", kn: "ಪ್ರಾಣಿಗಳು", emoji: "🐄" },
  { key: "clothes", en: "Clothes & Wear", kn: "ಬಟ್ಟೆ", emoji: "👕" },
];
