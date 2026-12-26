#pragma once

/** Connects the card. Its files appear under ROOT, like in any folder. */
namespace SdCard {
constexpr char ROOT[] = "/sd";

bool begin();
}  // namespace SdCard
