#pragma once

#include <cstdint>
#include <string>
#include <vector>

struct Album {
    std::string folder;
    std::string title;
    std::string artist;
    uint16_t trackCount;
};

struct Track {
    std::string path;
    std::string title;
    std::string artist;
    uint32_t seconds;

    /** The path is .../music/<folder>/<file> */
    std::string folder() const;
    std::string file() const;
};

/**
 * The albums on the card. Each one is a folder in <root>/music with its FLACs and an album.json.
 * Memory is scarce, so only the album names stay loaded: tracks are read one by one.
 */
class Library {
public:
    explicit Library(std::string root) : musicPath(std::move(root) + "/music") {}

    /** Reads the card again. An album without a valid album.json is an incomplete one: it is left out. */
    void load();

    /** Reads only that folder again: for when an album has just arrived. */
    void refresh(const std::string& folder);

    const std::vector<Album>& albums() const { return list; }

    /** Position of that folder in albums(), or -1. */
    int find(const std::string& folder) const;

    /** Id the backend gave the album, or empty if it cannot be read. */
    std::string readId(const Album& album) const;
    uint64_t sizeBytes(const Album& album) const;

    /** Deletes the folder, even if the album is incomplete. True if it is no longer there. */
    bool remove(const std::string& folder);

    std::string pathOf(const std::string& folder) const { return musicPath + "/" + folder; }

    /** Only letters, digits, _ and one extension, so nothing can escape from the music folder. */
    static bool isSafeName(const std::string& name);

private:
    bool readAlbum(const std::string& folder, Album& album) const;
    void forget(const std::string& folder);

    std::string musicPath;
    std::vector<Album> list;
};

/** The tracks of an album, read from the card when asked for. */
class TrackList {
public:
    TrackList(const Library& library, const std::string& folder);

    size_t size() const { return offsets.size(); }

    /** False if the card failed or the track does not exist. */
    bool read(size_t index, Track& track) const;

private:
    std::string folderPath;
    std::vector<uint32_t> offsets;  // where each track starts in album.json
};
