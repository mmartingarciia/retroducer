#include "Bookmark.h"

#include <cinttypes>
#include <cstdio>

std::string Bookmark::text() const {
    if (isEmpty()) return "";
    char numbers[48];
    snprintf(numbers, sizeof numbers, "%d %" PRIu32 " %" PRIu32 " %" PRIu32 " ", isShuffled, place.offset, place.blockFrame,
             place.frame);
    return numbers + folder + "/" + file;
}

Bookmark Bookmark::parse(const std::string& text) {
    Bookmark bookmark;
    int shuffled = 0;
    int length = 0;
    FlacFile::Place& place = bookmark.place;
    if (sscanf(text.c_str(), "%d %" SCNu32 " %" SCNu32 " %" SCNu32 " %n", &shuffled, &place.offset, &place.blockFrame,
               &place.frame, &length) != 4 || !length) {
        return {};
    }
    const size_t slash = text.find('/', length);
    if (slash == std::string::npos) return {};
    bookmark.isShuffled = shuffled;
    bookmark.folder = text.substr(length, slash - length);
    bookmark.file = text.substr(slash + 1);
    return bookmark;
}
