#include "Player.h"

#include <algorithm>

namespace {
constexpr size_t FILL_FRAMES = 512;
using Lock = std::lock_guard<std::mutex>;
}  // namespace

void Player::playAlbum(const Album& album, int start) {
    const Lock lock(mutex);
    fillPlaylist(&album);
    load(false, start);
}

void Player::playEverything() {
    const Lock lock(mutex);
    fillPlaylist(nullptr);
    load(true, Queue::NONE);
}

/** With one album, or with all of them. */
void Player::fillPlaylist(const Album* album) {
    playlist.clear();
    if (album) return playlist.add(*album);
    for (const Album& each : library.albums()) playlist.add(each);
}

void Player::setQueue(bool shuffled, int start) {
    if (queue.isShuffled() != shuffled) queue.toggleShuffle();
    queue.load(playlist.size(), start);
}

void Player::load(bool shuffled, int start) {
    setQueue(shuffled, start);
    changeTrack();
    this->start();
}

Bookmark Player::bookmark() const {
    const Lock lock(mutex);
    if (current == State::Stopped) return {};
    // It skips what was prepared but not heard, less than 0.2 seconds
    return {playing.folder(), playing.file(), queue.isShuffled(), file.isOpen() ? file.place() : resumeAt};
}

bool Player::resume(const Bookmark& bookmark) {
    const int album = library.find(bookmark.folder);
    if (album < 0) return false;
    const Lock lock(mutex);
    fillPlaylist(bookmark.isShuffled ? nullptr : &library.albums()[album]);
    bool isExact;
    setQueue(bookmark.isShuffled, playlist.find(library, bookmark.folder, bookmark.file, isExact));
    buffer.clear();
    file.close();
    isFinished = false;
    resumeAt = isExact ? bookmark.place : FlacFile::Place();
    current = State::Stopped;
    openCurrent();
    return current != State::Stopped;
}

void Player::play() {
    const Lock lock(mutex);
    if (current == State::Paused) start();
}

void Player::pause() {
    const Lock lock(mutex);
    if (current != State::Stopped) current = State::Paused;
}

void Player::toggle() {
    const Lock lock(mutex);
    if (current == State::Paused) start();
    else if (current != State::Stopped) current = State::Paused;
}

void Player::next() {
    const Lock lock(mutex);
    if (current == State::Stopped || !queue.skip(1)) return;
    changeTrack();
    start();
}

void Player::previous() {
    const bool isAtStart = second() <= RESTART_AFTER_SECONDS;
    const Lock lock(mutex);
    if (current == State::Stopped) return;
    const bool changes = isAtStart && queue.skip(-1);
    changeTrack();
    if (changes) start();
}

void Player::setOutputReady(bool ready) {
    const Lock lock(mutex);
    isOutputReady = ready;
    if (ready && current == State::Waiting) current = State::Playing;
    if (!ready && current == State::Playing) current = State::Paused;
}

void Player::closeCard() {
    const Lock lock(mutex);
    if (current != State::Stopped) current = State::Paused;
    if (file.isOpen()) resumeAt = file.place();
    file.close();
    isCardClosed = true;
}

void Player::reopenCard() {
    const Lock lock(mutex);
    isCardClosed = false;
    playlist.reread();
}

Track Player::track() const {
    const Lock lock(mutex);
    return playing;
}

Player::Place Player::place() const {
    const Lock lock(mutex);
    return {queue.place() + 1, queue.size()};
}

uint32_t Player::second() const {
    const Lock lock(mutex);
    const uint32_t read = file.isOpen() ? file.place().frame : resumeAt.frame;
    const uint32_t waiting = buffer.size();
    return read > waiting ? (read - waiting) / SAMPLE_RATE : 0;
}

bool Player::fill() {
    AudioFrame frames[FILL_FRAMES];
    const Lock lock(mutex);
    if (current == State::Stopped || isCardClosed) return false;
    if (isFinished) {
        // Waits until what is left has been heard, and stays ready to play the last track again
        if (buffer.size()) return false;
        isFinished = false;
        current = State::Paused;
        changeTrack();
        return true;
    }
    if (buffer.space() < FILL_FRAMES) return false;
    if (!file.isOpen()) openCurrent();
    if (!file.isOpen()) return false;

    const size_t count = file.read(frames, FILL_FRAMES);
    if (count) {
        buffer.write(frames, count);
        return true;
    }
    // The next track goes right after, without silence in between
    file.close();
    resumeAt = {};
    if (!queue.skip(1)) isFinished = true;
    return true;
}

void Player::render(AudioFrame* target, size_t count) {
    const size_t ready = current == State::Playing ? buffer.read(target, count) : 0;
    level.apply(target, ready);
    std::fill(target + ready, target + count, AudioFrame{0, 0});
}

void Player::start() {
    if (current == State::Stopped) return;
    current = isOutputReady ? State::Playing : State::Waiting;
}

/** Forgets what was ready and opens the queue's track from the start. */
void Player::changeTrack() {
    buffer.clear();
    file.close();
    resumeAt = {};
    isFinished = false;
    openCurrent();
}

/** Tracks that cannot be read are skipped. If there are none left, it stops. */
void Player::openCurrent() {
    while (queue.current() != Queue::NONE) {
        if (playlist.read(library, queue.current(), playing) && file.open(playing.path, resumeAt)) {
            if (current == State::Stopped) current = State::Paused;
            return;
        }
        resumeAt = {};
        if (!queue.skip(1)) break;
    }
    current = State::Stopped;
    playing = {};
}
