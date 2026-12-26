#pragma once

#include <string>
#include <vector>

/** Page the phone sees to choose the home WiFi. `error` explains why it is being asked again. */
std::string setupPage(const std::vector<std::string>& networks, const std::string& error);

/** Page shown after saving. */
std::string setupDonePage();
