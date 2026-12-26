#pragma once

#include <DeviceApi.h>

/** Connects the card. Its files appear under ROOT, like in any folder. */
namespace SdCard {
constexpr char ROOT[] = "/sd";

/** Gives power to the card and opens it. */
bool begin();

/** Closes the card and cuts its power, so it uses nothing while the device is off. */
void end();
DeviceApi::Space space();
}  // namespace SdCard
