#pragma once

#include <atomic>
#include <mutex>

#include "AudioBuffer.h"
#include "Bookmark.h"
#include "FlacFile.h"
#include "Library.h"
#include "Playlist.h"
#include "Queue.h"
#include "Volume.h"

/**
 * Plays the queue. Three tasks use it: the main one gives the orders, the sound one calls fill()
 * and the Bluetooth one calls render(), which never waits for the card.
 */
class Player {
public:
    enum class State {
        Stopped,  // nothing chosen
        Paused,
        Waiting,  // will play as soon as there are headphones
        Playing,
    };

    static constexpr uint32_t RESTART_AFTER_SECONDS = 3;

    Player(const Library& library, size_t bufferFrames, Queue::Random random)
        : library(library), buffer(bufferFrames), queue(std::move(random)) {}

    void playAlbum(const Album& album, int start = 0);
    /** All the music on the card, mixed. */
    void playEverything();

    /** Where it is now, to go back with resume(). Empty if nothing is chosen. */
    Bookmark bookmark() const;
    /**
     * Goes back to that track, paused. If the track is gone, to the first one of its album; false if
     * the album is gone too. All mixed, the rest gets a new order.
     */
    bool resume(const Bookmark& bookmark);

    void play();
    void pause();
    void toggle();
    void next();
    /** Goes back to the start of the track if it has been playing for a while, like the webapp. */
    void previous();

    /** Tells it if there are headphones. Without them it pauses, and it does not start again by itself. */
    void setOutputReady(bool ready);

    /** Pauses and leaves the card free so its files can change. It does nothing until reopenCard(). */
    void closeCard();
    void reopenCard();

    State state() const { return current; }
    Track track() const;
    uint32_t second() const;
    /** "Track 3 of 8" is {3, 8}. */
    struct Place {
        size_t number;
        size_t total;
    };
    Place place() const;
    Volume& volume() { return level; }

    /** Prepares a bit of sound. False if there is nothing to do for now. */
    bool fill();
    /** Always gives `count` frames: silence if there is nothing to play. */
    void render(AudioFrame* target, size_t count);

private:
    void fillPlaylist(const Album* album);
    void setQueue(bool shuffled, int start);
    void load(bool shuffled, int start);
    void start();
    void openCurrent();
    void changeTrack();

    const Library& library;
    AudioBuffer buffer;
    Volume level;
    std::atomic<State> current{State::Stopped};

    mutable std::mutex mutex;  // for everything below
    Playlist playlist;
    Queue queue;
    Track playing;
    FlacFile file;
    FlacFile::Place resumeAt;
    bool isOutputReady = false;
    bool isCardClosed = false;
    bool isFinished = false;  // the last track was read to the end
};
