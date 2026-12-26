#pragma once

#include <cstddef>
#include <cstdint>
#include <string>
#include <tuple>
#include <vector>

/** Everything the screen has to show, already in words. Painter turns it into pixels. */
struct View {
    enum class Kind { List, Playing, Message };
    struct Row {
        std::string text;
        std::string detail;
        bool operator==(const Row& other) const { return text == other.text && detail == other.detail; }
    };

    Kind kind = Kind::List;
    /** Title of the list or message, or the album that is playing. */
    std::string heading;

    /** Bars of the battery next to the heading, from 0 to 4, or -1 to leave it out. */
    int battery = -1;

    // List: only the rows that fit. Message: each text is the name of its detail
    std::vector<Row> rows;
    size_t selected = 0;  // within rows
    size_t first = 0;     // place of rows[0] in the whole list
    size_t total = 0;
    /** What to say when there are no rows. Below the rows in a message. */
    std::string hint;

    // Playing
    std::string title;
    std::string artist;
    std::string place;
    std::string status;
    uint32_t second = 0;
    uint32_t seconds = 0;
    int volume = -1;  // from 0 to 100, or -1 to show the progress instead

    /** Covers part of the screen for a moment. */
    std::string notice;

private:
    auto fields() const {
        return std::tie(kind, heading, rows, selected, first, total, hint, title, artist, place, status, second, seconds,
                        volume, notice, battery);
    }

public:
    bool operator==(const View& other) const { return fields() == other.fields(); }
    bool operator!=(const View& other) const { return !(*this == other); }
};
