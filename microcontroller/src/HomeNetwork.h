#pragma once

#include <string>

#include "SetupPortal.h"

/** Joins the home WiFi. If it does not know it or cannot find it, creates its own network to set it up. */
class HomeNetwork {
public:
    enum class State { Off, Connecting, Setup, Connected };

    explicit HomeNetwork(const std::string& deviceId) : ownName("Retroducer-" + deviceId) {}

    /** Connects to the saved network. With `change`, or if there is none, it asks for a new one. */
    void start(bool change = false);
    void stop();

    /** Call on every loop. */
    void update();

    State state() const { return current; }

    const std::string& homeName() const { return credentials.network; }

    /** What to show on the screen during Setup. */
    const std::string& setupName() const { return ownName; }
    const std::string& setupPassword() const { return ownPassword; }

private:
    void connect();
    void openSetup(const std::string& error);

    const std::string ownName;
    std::string ownPassword;
    State current = State::Off;
    SetupPortal portal;
    WifiCredentials credentials;
    bool isSaved = false;
    uint32_t connectingSince = 0;
};
