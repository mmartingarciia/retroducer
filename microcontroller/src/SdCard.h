#pragma once

#include <DeviceApi.h>

/** Connects the card. Its files appear under ROOT, like in any folder. */
namespace SdCard {
constexpr char ROOT[] = "/sd";

bool begin();
void end();
DeviceApi::Space space();
}  // namespace SdCard
