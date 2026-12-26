#include "SortKey.h"

#include <cctype>
#include <cstdint>

namespace {
// Letters without accents for U+00C0 to U+017F, two characters each ("ae", "ss" keep only the first)
constexpr char PLAIN[] =
    "aaaaaaaceeeeiiiidnooooo*ouuuuypsaaaaaaaceeeeiiiidnooooo/ouuuuypy"
    "aaaaaaccccccccddddeeeeeeeeeegggggggghhhhiiiiiiiiiiiijjkkklllllll"
    "lllnnnnnnnnnoooooooorrrrrrssssssssttttttuuuuuuuuuuuuwwyyyzzzzzzs";
static_assert(sizeof(PLAIN) - 1 == 0x17F - 0xC0 + 1, "One letter for each code point");

bool isDigit(const std::string& s, size_t i) {
    return i < s.size() && s[i] >= '0' && s[i] <= '9';
}

/** Takes one letter from UTF-8 text, in lower case and without its accent. */
uint8_t nextLetter(const std::string& s, size_t& i) {
    const uint8_t first = s[i++];
    if (first < 0x80) return std::tolower(first);
    if (first >= 0xC3 && first <= 0xC5 && i < s.size()) {
        const uint16_t code = ((first & 0x1F) << 6) | (s[i++] & 0x3F);
        return PLAIN[code - 0xC0];
    }
    return first;
}

/** Skips the zeros on the left and returns where the number ends. */
size_t numberEnd(const std::string& s, size_t& i) {
    while (s[i] == '0' && isDigit(s, i + 1)) i++;
    size_t end = i;
    while (isDigit(s, end)) end++;
    return end;
}
}  // namespace

int compareNames(const std::string& a, const std::string& b) {
    size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        if (isDigit(a, i) && isDigit(b, j)) {
            const size_t endA = numberEnd(a, i), endB = numberEnd(b, j);
            if (endA - i != endB - j) return endA - i < endB - j ? -1 : 1;
            if (const int order = a.compare(i, endA - i, b, j, endB - j)) return order;
            i = endA;
            j = endB;
            continue;
        }
        const uint8_t letterA = nextLetter(a, i), letterB = nextLetter(b, j);
        if (letterA != letterB) return letterA < letterB ? -1 : 1;
    }
    return static_cast<int>(i < a.size()) - static_cast<int>(j < b.size());
}
