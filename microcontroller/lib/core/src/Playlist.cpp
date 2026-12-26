#include "Playlist.h"

#include <algorithm>

void Playlist::clear() {
    parts.clear();
    trackCount = 0;
    openPart = nullptr;
    openTracks.reset();
}

void Playlist::add(const Album& album) {
    parts.push_back({album.folder, static_cast<uint16_t>(trackCount)});
    trackCount += album.trackCount;
    openPart = nullptr;  // the parts may have moved
}

bool Playlist::read(const Library& library, size_t position, Track& track) {
    if (position >= trackCount) return false;
    const Part& part = *(std::upper_bound(parts.begin(), parts.end(), position,
                                          [](size_t p, const Part& other) { return p < other.first; }) - 1);
    if (openPart != &part) {
        openTracks = std::make_unique<TrackList>(library, part.folder);
        openPart = &part;
    }
    if (openTracks->read(position - part.first, track)) return true;
    openPart = nullptr;  // so it tries again if the album comes back
    return false;
}

size_t Playlist::find(const Library& library, const std::string& folder, const std::string& file, bool& isExact) {
    isExact = false;
    for (const Part& part : parts) {
        if (part.folder != folder) continue;
        const TrackList tracks(library, folder);
        Track track;
        for (size_t i = 0; i < tracks.size(); i++) {
            if (!tracks.read(i, track) || track.file() != file) continue;
            isExact = true;
            return part.first + i;
        }
        return part.first;
    }
    return 0;
}
