// 5 themed Kannada words for each vowel/consonant — used in ExerciseDetail
// to give patients real-world examples for the letter they are practicing.

export interface LetterWord {
  emoji: string;
  kannada: string;
  transliteration: string;
  english: string;
}

export const letterWords: Record<string, LetterWord[]> = {
  // ===== Vowels =====
  "ಅ": [
    { emoji: "👩", kannada: "ಅಮ್ಮ", transliteration: "amma", english: "Mother" },
    { emoji: "👨", kannada: "ಅಪ್ಪ", transliteration: "appa", english: "Father" },
    { emoji: "🍚", kannada: "ಅನ್ನ", transliteration: "anna", english: "Rice" },
    { emoji: "🧑‍🤝‍🧑", kannada: "ಅಣ್ಣ", transliteration: "aṇṇa", english: "Elder brother" },
    { emoji: "👵", kannada: "ಅಜ್ಜಿ", transliteration: "ajji", english: "Grandmother" },
  ],
  "ಆ": [
    { emoji: "🌌", kannada: "ಆಕಾಶ", transliteration: "ākāsha", english: "Sky" },
    { emoji: "🍎", kannada: "ಆಹಾರ", transliteration: "āhāra", english: "Food" },
    { emoji: "🏥", kannada: "ಆಸ್ಪತ್ರೆ", transliteration: "āspatre", english: "Hospital" },
    { emoji: "💚", kannada: "ಆರೋಗ್ಯ", transliteration: "ārōgya", english: "Health" },
    { emoji: "🎨", kannada: "ಆಟ", transliteration: "āṭa", english: "Game/play" },
  ],
  "ಇ": [
    { emoji: "🌍", kannada: "ಇಲ್ಲಿ", transliteration: "illi", english: "Here" },
    { emoji: "🚫", kannada: "ಇಲ್ಲ", transliteration: "illa", english: "No / not" },
    { emoji: "📅", kannada: "ಇಂದು", transliteration: "indu", english: "Today" },
    { emoji: "👤", kannada: "ಇವನು", transliteration: "ivanu", english: "He (this one)" },
    { emoji: "🎁", kannada: "ಇಷ್ಟ", transliteration: "ishṭa", english: "Like / desire" },
  ],
  "ಈ": [
    { emoji: "📍", kannada: "ಈಗ", transliteration: "īga", english: "Now" },
    { emoji: "🏊", kannada: "ಈಜು", transliteration: "īju", english: "Swim" },
    { emoji: "👀", kannada: "ಈಕ್ಷಣ", transliteration: "īkshaṇa", english: "Sight" },
    { emoji: "🤲", kannada: "ಈಯು", transliteration: "īyu", english: "Give" },
    { emoji: "📜", kannada: "ಈ", transliteration: "ī", english: "This" },
  ],
  "ಉ": [
    { emoji: "🍽️", kannada: "ಊಟ", transliteration: "ūṭa", english: "Meal" },
    { emoji: "🌬️", kannada: "ಉಸಿರು", transliteration: "usiru", english: "Breath" },
    { emoji: "🌅", kannada: "ಉದಯ", transliteration: "udaya", english: "Sunrise" },
    { emoji: "🐿️", kannada: "ಉಡುಪು", transliteration: "uḍupu", english: "Clothing" },
    { emoji: "⚙️", kannada: "ಉಪಯೋಗ", transliteration: "upayōga", english: "Use" },
  ],
  "ಊ": [
    { emoji: "🏘️", kannada: "ಊರು", transliteration: "ūru", english: "Town" },
    { emoji: "🍛", kannada: "ಊಟ", transliteration: "ūṭa", english: "Meal" },
    { emoji: "🦯", kannada: "ಊರುಗೋಲು", transliteration: "ūrugōlu", english: "Walking stick" },
    { emoji: "🌬️", kannada: "ಊದು", transliteration: "ūdu", english: "Blow" },
    { emoji: "⚡", kannada: "ಊರ್ಜೆ", transliteration: "ūrje", english: "Energy" },
  ],
  "ಎ": [
    { emoji: "🐃", kannada: "ಎಮ್ಮೆ", transliteration: "emme", english: "Buffalo" },
    { emoji: "🍃", kannada: "ಎಲೆ", transliteration: "ele", english: "Leaf" },
    { emoji: "🔢", kannada: "ಎಣಿಕೆ", transliteration: "eṇike", english: "Counting" },
    { emoji: "❓", kannada: "ಎಲ್ಲಿ", transliteration: "elli", english: "Where" },
    { emoji: "👫", kannada: "ಎಲ್ಲರೂ", transliteration: "ellarū", english: "Everyone" },
  ],
  "ಏ": [
    { emoji: "✈️", kannada: "ಏರು", transliteration: "ēru", english: "Climb / rise" },
    { emoji: "1️⃣", kannada: "ಏಕ", transliteration: "ēka", english: "One" },
    { emoji: "🦅", kannada: "ಏಪ್ರಿಲ್", transliteration: "ēpril", english: "April" },
    { emoji: "🌾", kannada: "ಏಳು", transliteration: "ēḷu", english: "Seven / get up" },
    { emoji: "🔁", kannada: "ಏಕೆ", transliteration: "ēke", english: "Why" },
  ],
  "ಐ": [
    { emoji: "5️⃣", kannada: "ಐದು", transliteration: "aidu", english: "Five" },
    { emoji: "🎉", kannada: "ಐಸಿರಿ", transliteration: "aisiri", english: "Wealth" },
    { emoji: "🦌", kannada: "ಐರಾವತ", transliteration: "airāvata", english: "Elephant" },
    { emoji: "🤝", kannada: "ಐಕ್ಯ", transliteration: "aikya", english: "Unity" },
    { emoji: "🏛️", kannada: "ಐತಿಹ್ಯ", transliteration: "aitihya", english: "Tradition" },
  ],
  "ಒ": [
    { emoji: "🐪", kannada: "ಒಂಟೆ", transliteration: "oṇṭe", english: "Camel" },
    { emoji: "1️⃣", kannada: "ಒಂದು", transliteration: "ondu", english: "One" },
    { emoji: "🤝", kannada: "ಒಗ್ಗಟ್ಟು", transliteration: "oggaṭṭu", english: "Unity" },
    { emoji: "❤️", kannada: "ಒಲವು", transliteration: "olavu", english: "Affection" },
    { emoji: "👌", kannada: "ಒಪ್ಪಿಗೆ", transliteration: "oppige", english: "Agreement" },
  ],
  "ಓ": [
    { emoji: "🏃", kannada: "ಓಡು", transliteration: "ōḍu", english: "Run" },
    { emoji: "📖", kannada: "ಓದು", transliteration: "ōdu", english: "Read" },
    { emoji: "🌊", kannada: "ಓಲಗ", transliteration: "ōlaga", english: "Court / hall" },
    { emoji: "👂", kannada: "ಓಗೊಡು", transliteration: "ōgoḍu", english: "Listen" },
    { emoji: "🏠", kannada: "ಓಣಿ", transliteration: "ōṇi", english: "Lane" },
  ],
  "ಔ": [
    { emoji: "💊", kannada: "ಔಷಧಿ", transliteration: "auṣadhi", english: "Medicine" },
    { emoji: "🎉", kannada: "ಔತಣ", transliteration: "autaṇa", english: "Feast" },
    { emoji: "✨", kannada: "ಔನ್ನತ್ಯ", transliteration: "aunnatya", english: "Greatness" },
    { emoji: "🪔", kannada: "ಔದಾರ್ಯ", transliteration: "audārya", english: "Generosity" },
    { emoji: "🏛️", kannada: "ಔಪಚಾರಿಕ", transliteration: "aupachārika", english: "Formal" },
  ],

  // ===== Selected Consonants (most common, used in everyday words) =====
  "ಕ": [
    { emoji: "🚗", kannada: "ಕಾರು", transliteration: "kāru", english: "Car" },
    { emoji: "👁️", kannada: "ಕಣ್ಣು", transliteration: "kaṇṇu", english: "Eye" },
    { emoji: "✋", kannada: "ಕೈ", transliteration: "kai", english: "Hand" },
    { emoji: "🦵", kannada: "ಕಾಲು", transliteration: "kālu", english: "Leg" },
    { emoji: "📞", kannada: "ಕರೆ", transliteration: "kare", english: "Call" },
  ],
  "ಗ": [
    { emoji: "🐘", kannada: "ಗಜ", transliteration: "gaja", english: "Elephant" },
    { emoji: "🌬️", kannada: "ಗಾಳಿ", transliteration: "gāḷi", english: "Wind" },
    { emoji: "🔔", kannada: "ಗಂಟೆ", transliteration: "gaṇṭe", english: "Bell / hour" },
    { emoji: "🎵", kannada: "ಗೀತೆ", transliteration: "gīte", english: "Song" },
    { emoji: "🏠", kannada: "ಗೋಡೆ", transliteration: "gōḍe", english: "Wall" },
  ],
  "ಚ": [
    { emoji: "☕", kannada: "ಚಹಾ", transliteration: "chahā", english: "Tea" },
    { emoji: "🌙", kannada: "ಚಂದ್ರ", transliteration: "chandra", english: "Moon" },
    { emoji: "📚", kannada: "ಚಿತ್ರ", transliteration: "chitra", english: "Picture" },
    { emoji: "⭐", kannada: "ಚಿಕ್ಕ", transliteration: "chikka", english: "Small" },
    { emoji: "🌼", kannada: "ಚೆನ್ನಾಗಿ", transliteration: "chennāgi", english: "Well / good" },
  ],
  "ಜ": [
    { emoji: "💧", kannada: "ಜಲ", transliteration: "jala", english: "Water" },
    { emoji: "🌍", kannada: "ಜಗತ್ತು", transliteration: "jagattu", english: "World" },
    { emoji: "🏆", kannada: "ಜಯ", transliteration: "jaya", english: "Victory" },
    { emoji: "🧠", kannada: "ಜ್ಞಾನ", transliteration: "jñāna", english: "Knowledge" },
    { emoji: "👶", kannada: "ಜನನ", transliteration: "janana", english: "Birth" },
  ],
  "ತ": [
    { emoji: "👧", kannada: "ತಂಗಿ", transliteration: "tangi", english: "Younger sister" },
    { emoji: "👦", kannada: "ತಮ್ಮ", transliteration: "tamma", english: "Younger brother" },
    { emoji: "🤍", kannada: "ತಾಯಿ", transliteration: "tāyi", english: "Mother" },
    { emoji: "🥗", kannada: "ತರಕಾರಿ", transliteration: "tarakāri", english: "Vegetable" },
    { emoji: "📖", kannada: "ತರಗತಿ", transliteration: "taragati", english: "Class" },
  ],
  "ದ": [
    { emoji: "🚪", kannada: "ದಾರಿ", transliteration: "dāri", english: "Path" },
    { emoji: "👁️", kannada: "ದೃಷ್ಟಿ", transliteration: "dṛshṭi", english: "Vision" },
    { emoji: "🏛️", kannada: "ದೇವಸ್ಥಾನ", transliteration: "dēvasthāna", english: "Temple" },
    { emoji: "💎", kannada: "ದಿನ", transliteration: "dina", english: "Day" },
    { emoji: "🍯", kannada: "ದೋಸೆ", transliteration: "dōse", english: "Dosa" },
  ],
  "ನ": [
    { emoji: "💧", kannada: "ನೀರು", transliteration: "nīru", english: "Water" },
    { emoji: "🙏", kannada: "ನಮಸ್ಕಾರ", transliteration: "namaskāra", english: "Hello" },
    { emoji: "💃", kannada: "ನೃತ್ಯ", transliteration: "nṛtya", english: "Dance" },
    { emoji: "😴", kannada: "ನಿದ್ರೆ", transliteration: "nidre", english: "Sleep" },
    { emoji: "🌟", kannada: "ನಕ್ಷತ್ರ", transliteration: "nakshatra", english: "Star" },
  ],
  "ಪ": [
    { emoji: "🐦", kannada: "ಪಕ್ಷಿ", transliteration: "pakshi", english: "Bird" },
    { emoji: "📖", kannada: "ಪುಸ್ತಕ", transliteration: "pustaka", english: "Book" },
    { emoji: "🌸", kannada: "ಪರಿಮಳ", transliteration: "parimaḷa", english: "Fragrance" },
    { emoji: "🍃", kannada: "ಪತ್ರ", transliteration: "patra", english: "Letter / leaf" },
    { emoji: "🥛", kannada: "ಪಾನೀಯ", transliteration: "pānīya", english: "Drink" },
  ],
  "ಬ": [
    { emoji: "🚌", kannada: "ಬಸ್ಸು", transliteration: "bassu", english: "Bus" },
    { emoji: "👕", kannada: "ಬಟ್ಟೆ", transliteration: "baṭṭe", english: "Cloth" },
    { emoji: "🍌", kannada: "ಬಾಳೆಹಣ್ಣು", transliteration: "bāḷehaṇṇu", english: "Banana" },
    { emoji: "👄", kannada: "ಬಾಯಿ", transliteration: "bāyi", english: "Mouth" },
    { emoji: "📝", kannada: "ಬರೆ", transliteration: "bare", english: "Write" },
  ],
  "ಮ": [
    { emoji: "🏠", kannada: "ಮನೆ", transliteration: "mane", english: "House" },
    { emoji: "🌳", kannada: "ಮರ", transliteration: "mara", english: "Tree" },
    { emoji: "🌧️", kannada: "ಮಳೆ", transliteration: "maḷe", english: "Rain" },
    { emoji: "🥭", kannada: "ಮಾವಿನಹಣ್ಣು", transliteration: "māvinahaṇṇu", english: "Mango" },
    { emoji: "👶", kannada: "ಮಗು", transliteration: "magu", english: "Child" },
  ],
  "ಯ": [
    { emoji: "🚂", kannada: "ಯಂತ್ರ", transliteration: "yantra", english: "Machine" },
    { emoji: "🧘", kannada: "ಯೋಗ", transliteration: "yōga", english: "Yoga" },
    { emoji: "🤔", kannada: "ಯೋಚನೆ", transliteration: "yōchane", english: "Thought" },
    { emoji: "🛤️", kannada: "ಯಾತ್ರೆ", transliteration: "yātre", english: "Journey" },
    { emoji: "👤", kannada: "ಯಾರು", transliteration: "yāru", english: "Who" },
  ],
  "ರ": [
    { emoji: "🚆", kannada: "ರೈಲು", transliteration: "railu", english: "Train" },
    { emoji: "👑", kannada: "ರಾಜ", transliteration: "rāja", english: "King" },
    { emoji: "🌹", kannada: "ರಸ", transliteration: "rasa", english: "Juice" },
    { emoji: "🌃", kannada: "ರಾತ್ರಿ", transliteration: "rātri", english: "Night" },
    { emoji: "🎨", kannada: "ರಂಗು", transliteration: "raṅgu", english: "Color" },
  ],
  "ಲ": [
    { emoji: "🪔", kannada: "ಲತೆ", transliteration: "late", english: "Vine" },
    { emoji: "✍️", kannada: "ಲೇಖನ", transliteration: "lēkhana", english: "Writing" },
    { emoji: "💰", kannada: "ಲಾಭ", transliteration: "lābha", english: "Profit" },
    { emoji: "🧒", kannada: "ಲಲಿತ", transliteration: "lalita", english: "Graceful" },
    { emoji: "🎯", kannada: "ಲಕ್ಷ್ಯ", transliteration: "lakshya", english: "Goal" },
  ],
  "ವ": [
    { emoji: "👨‍⚕️", kannada: "ವೈದ್ಯ", transliteration: "vaidya", english: "Doctor" },
    { emoji: "📅", kannada: "ವಾರ", transliteration: "vāra", english: "Week" },
    { emoji: "💬", kannada: "ವಾಕ್ಯ", transliteration: "vākya", english: "Sentence" },
    { emoji: "🌳", kannada: "ವನ", transliteration: "vana", english: "Forest" },
    { emoji: "🎒", kannada: "ವಸ್ತು", transliteration: "vastu", english: "Object" },
  ],
  "ಸ": [
    { emoji: "🌞", kannada: "ಸೂರ್ಯ", transliteration: "sūrya", english: "Sun" },
    { emoji: "😊", kannada: "ಸಂತೋಷ", transliteration: "santōsha", english: "Happiness" },
    { emoji: "🤝", kannada: "ಸಹಾಯ", transliteration: "sahāya", english: "Help" },
    { emoji: "🛁", kannada: "ಸ್ನಾನ", transliteration: "snāna", english: "Bath" },
    { emoji: "👫", kannada: "ಸ್ನೇಹಿತ", transliteration: "snēhita", english: "Friend" },
  ],
  "ಹ": [
    { emoji: "🥛", kannada: "ಹಾಲು", transliteration: "hālu", english: "Milk" },
    { emoji: "🌸", kannada: "ಹೂವು", transliteration: "hūvu", english: "Flower" },
    { emoji: "🍎", kannada: "ಹಣ್ಣು", transliteration: "haṇṇu", english: "Fruit" },
    { emoji: "❤️", kannada: "ಹೃದಯ", transliteration: "hṛdaya", english: "Heart" },
    { emoji: "🛣️", kannada: "ಹಾದಿ", transliteration: "hādi", english: "Road" },
  ],
};

export function getLetterWords(letter: string): LetterWord[] {
  return letterWords[letter] ?? [];
}
