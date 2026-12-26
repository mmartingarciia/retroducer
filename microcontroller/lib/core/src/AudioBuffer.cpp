#include "AudioBuffer.h"

#include <algorithm>

size_t AudioBuffer::write(const AudioFrame* source, size_t count) {
    const std::lock_guard<std::mutex> lock(mutex);
    count = std::min(count, frames.size() - used);
    const size_t start = (first + used) % frames.size();
    const size_t untilEnd = std::min(count, frames.size() - start);
    std::copy_n(source, untilEnd, frames.begin() + start);
    std::copy_n(source + untilEnd, count - untilEnd, frames.begin());
    used += count;
    return count;
}

size_t AudioBuffer::read(AudioFrame* target, size_t count) {
    const std::lock_guard<std::mutex> lock(mutex);
    count = std::min(count, used);
    const size_t untilEnd = std::min(count, frames.size() - first);
    std::copy_n(frames.begin() + first, untilEnd, target);
    std::copy_n(frames.begin(), count - untilEnd, target + untilEnd);
    first = (first + count) % frames.size();
    used -= count;
    return count;
}

void AudioBuffer::clear() {
    const std::lock_guard<std::mutex> lock(mutex);
    first = used = 0;
}

size_t AudioBuffer::size() const {
    const std::lock_guard<std::mutex> lock(mutex);
    return used;
}
