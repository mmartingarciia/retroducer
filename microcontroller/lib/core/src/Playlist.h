#pragma once

#include <memory>
#include <string>
#include <vector>

#include "Library.h"

/** The tracks to play, from one album or from many, one after the other. Only remembers the folders. */
class Playlist {
public:
    void clear();
    void add(const Album& album);

    size_t size() const { return trackCount; }

    /** Position of that track. If it is not there, `isExact` is false and it is the first one of its album. */
    size_t find(const Library& library, const std::string& folder, const std::string& file, bool& isExact);

    /** Call it if the files may have changed. */
    void reread() { openPart = nullptr; }

    /** False if the track is no longer on the card. */
    bool read(const Library& library, size_t position, Track& track);

private:
    struct Part {
        std::string folder;
        uint16_t first;  // position of its first track
    };
    std::vector<Part> parts;
    size_t trackCount = 0;

    // The last album that was read, since the next track is usually in the same one
    const Part* openPart = nullptr;
    std::unique_ptr<TrackList> openTracks;
};
