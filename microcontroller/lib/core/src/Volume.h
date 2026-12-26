#pragma once

#include <atomic>
#include <cstddef>
#include <cstdint>

#include "AudioBuffer.h"

/** The device's own volume, in steps that sound evenly spaced. 0 is silence. */
class Volume {
public:
    static constexpr int MAX = 20;

    int get() const { return step; }
    void set(int value);
    void change(int steps) { set(step + steps); }

    void apply(AudioFrame* frames, size_t count) const;

private:
    std::atomic<int> step{MAX / 2};
    std::atomic<int32_t> gain{gainOf(MAX / 2)};  // over 65536

    static int32_t gainOf(int step);
};
