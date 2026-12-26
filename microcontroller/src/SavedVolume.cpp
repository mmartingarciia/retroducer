#include "SavedVolume.h"

#include <Arduino.h>
#include <Preferences.h>

namespace {
constexpr char STORAGE[] = "sound";
constexpr char KEY[] = "volume";
constexpr uint32_t STILL_MS = 3000;
}  // namespace

void SavedVolume::begin() {
    Preferences storage;
    if (storage.begin(STORAGE, true)) volume.set(storage.getUChar(KEY, volume.get()));
    saved = seen = volume.get();
}

void SavedVolume::update() {
    const int now = volume.get();
    if (now != seen) {
        seen = now;
        seenAt = millis();
    } else if (now != saved && millis() - seenAt >= STILL_MS) {
        save();
    }
}

void SavedVolume::save() {
    if (volume.get() == saved) return;
    saved = volume.get();
    Preferences storage;
    storage.begin(STORAGE, false);
    storage.putUChar(KEY, saved);
}
