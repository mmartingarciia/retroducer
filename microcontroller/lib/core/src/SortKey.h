#pragma once

#include <string>

/**
 * Compares names the way the webapp sorts them: ignores case and accents,
 * and "n.º 2" goes before "n.º 10". Negative if `a` goes first.
 */
int compareNames(const std::string& a, const std::string& b);
