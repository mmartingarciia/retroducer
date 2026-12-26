#include "Volume.h"

#include <algorithm>
#include <cmath>

namespace {
constexpr float DECIBELS_PER_STEP = 2.5f;
constexpr int32_t FULL_GAIN = 65536;
}  // namespace

void Volume::set(int value) {
    step = std::clamp(value, 0, MAX);
    gain = gainOf(step);
}

void Volume::apply(AudioFrame* frames, size_t count) const {
    const int32_t now = gain;
    if (now == FULL_GAIN) return;
    for (size_t i = 0; i < count; i++) {
        frames[i].left = frames[i].left * now / FULL_GAIN;
        frames[i].right = frames[i].right * now / FULL_GAIN;
    }
}

int32_t Volume::gainOf(int step) {
    if (step == 0) return 0;
    return std::lround(FULL_GAIN * std::pow(10.0f, (step - MAX) * DECIBELS_PER_STEP / 20));
}
