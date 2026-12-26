#pragma once

#include <string>

#include "FlacFile.h"

/**
 * Where the music was left, to go on from there after turning off. It has names and not positions,
 * so if the album or the track are no longer on the card, it is simply not found.
 */
struct Bookmark {
    std::string folder;
    std::string file;
    bool isShuffled = false;
    FlacFile::Place place;

    bool isEmpty() const { return folder.empty(); }

    /** One line of text, to save it. */
    std::string text() const;
    /** Empty if the text is not valid. */
    static Bookmark parse(const std::string& text);
};
