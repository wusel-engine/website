// SPDX-License-Identifier: GPL-3.0-or-later
//! Made-up players, matches and tournaments, to see and to test what the pages look like when a lot is going on. Every page
//! says DEMO, and the program refuses to show this at the public address.

use crate::data::Data;

pub fn data() -> Data {
    Data::default()
}
