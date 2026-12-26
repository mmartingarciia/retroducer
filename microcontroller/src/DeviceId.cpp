#include "DeviceId.h"

#include <Arduino.h>

std::string deviceId() {
    // The first half of the address is the manufacturer's: the same on many chips
    const uint32_t unique = ESP.getEfuseMac() >> 24;
    const uint8_t* bytes = reinterpret_cast<const uint8_t*>(&unique);
    char text[7];
    snprintf(text, sizeof(text), "%02x%02x%02x", bytes[0], bytes[1], bytes[2]);
    return text;
}
