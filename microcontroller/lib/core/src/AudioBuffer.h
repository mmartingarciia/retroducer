#pragma once

#include <cstddef>
#include <cstdint>
#include <mutex>
#include <vector>

/** One instant of sound: 16 bits per ear, 44100 of these each second. */
struct AudioFrame {
    int16_t left;
    int16_t right;
};
constexpr uint32_t SAMPLE_RATE = 44100;

/**
 * Sound that is ready to play. One task fills it from the card and the Bluetooth one empties it,
 * so a slow read is not heard. The lock is only held while copying.
 */
class AudioBuffer {
public:
    explicit AudioBuffer(size_t capacity) : frames(capacity) {}

    /** Both return how many frames they could copy. */
    size_t write(const AudioFrame* source, size_t count);
    size_t read(AudioFrame* target, size_t count);

    void clear();
    size_t size() const;
    size_t space() const { return frames.size() - size(); }

private:
    mutable std::mutex mutex;
    std::vector<AudioFrame> frames;
    size_t first = 0;
    size_t used = 0;
};
