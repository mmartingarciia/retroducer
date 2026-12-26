#include "SavedPlace.h"

#include <Arduino.h>
#include <Preferences.h>

namespace {
constexpr char STORAGE[] = "place";
constexpr char KEY[] = "bookmark";
constexpr uint32_t SAVE_EVERY_MS = 60000;
}  // namespace

Bookmark SavedPlace::read() {
    Preferences storage;
    if (!storage.begin(STORAGE, true)) return {};  // nothing saved yet
    return Bookmark::parse(storage.getString(KEY, "").c_str());
}

void SavedPlace::update() {
    const bool isPlaying = player.state() == Player::State::Playing;
    if (isPlaying && !wasPlaying) savedAt = millis();
    const bool hasPaused = wasPlaying && !isPlaying;
    wasPlaying = isPlaying;
    if (hasPaused || (isPlaying && millis() - savedAt >= SAVE_EVERY_MS)) save();
}

void SavedPlace::save() {
    savedAt = millis();
    const std::string text = player.bookmark().text();
    if (text.empty() || text == saved) return;
    Preferences storage;
    storage.begin(STORAGE, false);
    storage.putString(KEY, text.c_str());
    saved = text;
}
