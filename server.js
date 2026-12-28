// server.ts
import express from "express";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";

// src/game/squads.ts
function mkPlayer(id, name, shortName, jerseyNumber, role, batHand, bowlStyle, bat, bowl, field, face, overrides) {
  const clamp = (v) => Math.max(35, Math.min(99, Math.round(v)));
  return {
    id,
    name,
    shortName,
    jerseyNumber,
    role,
    batHand,
    bowlStyle,
    ratings: {
      t20: { bat: clamp(bat), bowl: clamp(bowl), field: clamp(field) },
      odi: {
        bat: clamp(overrides?.odiBat ?? bat),
        bowl: clamp(overrides?.odiBowl ?? bowl),
        field: clamp(field)
      },
      test: {
        bat: clamp(overrides?.testBat ?? bat - 3),
        bowl: clamp(overrides?.testBowl ?? bowl + 2),
        field: clamp(field)
      }
    },
    face
  };
}
var STADIUMS = [
  {
    id: "mcg",
    name: "Melbourne Cricket Ground",
    city: "Melbourne",
    country: "Australia",
    boundaryMeters: 80,
    skyTheme: "day",
    standColors: ["#2a3946", "#1e4e6e", "#b98d30"],
    turfColors: ["#1f7a38", "#268941"],
    defaultPitch: "HARD",
    defaultWeather: "SUNNY",
    imageUrl: "/src/assets/images/stadium_mcg_day_1798426994919.jpg",
    crowdEnergy: 0.92
  },
  {
    id: "lords",
    name: "Lord's Cricket Ground",
    city: "London",
    country: "England",
    boundaryMeters: 68,
    skyTheme: "overcast",
    standColors: ["#7d2e24", "#ded5c4", "#264331"],
    turfColors: ["#236c33", "#2a793b"],
    defaultPitch: "GREEN",
    defaultWeather: "OVERCAST",
    imageUrl: "/src/assets/images/stadium_lords_overcast_1798426993283.jpg",
    crowdEnergy: 0.78
  },
  {
    id: "wankhede",
    name: "Wankhede Stadium",
    city: "Mumbai",
    country: "India",
    boundaryMeters: 66,
    skyTheme: "dusk",
    standColors: ["#1f4b8c", "#b7322c", "#e6b13c"],
    turfColors: ["#1c7536", "#22833f"],
    defaultPitch: "BALANCED",
    defaultWeather: "DUSK_DEW",
    imageUrl: "/src/assets/images/stadium_wankhede_evening_1798426995754.jpg",
    crowdEnergy: 1
  },
  {
    id: "chinnaswamy",
    name: "M. Chinnaswamy Stadium",
    city: "Bengaluru",
    country: "India",
    boundaryMeters: 62,
    skyTheme: "night",
    standColors: ["#8c1d28", "#1b2029", "#d4a024"],
    turfColors: ["#1d7a39", "#258b43"],
    defaultPitch: "HARD",
    defaultWeather: "DUSK_DEW",
    imageUrl: "/src/assets/images/stadium_chinnaswamy_night_1798426996527.jpg",
    crowdEnergy: 1
  },
  {
    id: "eden",
    name: "Eden Gardens",
    city: "Kolkata",
    country: "India",
    boundaryMeters: 71,
    skyTheme: "night",
    standColors: ["#2f2159", "#c4962c", "#182438"],
    turfColors: ["#1c6d32", "#227c3a"],
    defaultPitch: "DUSTY",
    defaultWeather: "DUSK_DEW",
    crowdEnergy: 0.96
  },
  {
    id: "newlands",
    name: "Newlands Cricket Ground",
    city: "Cape Town",
    country: "South Africa",
    boundaryMeters: 70,
    skyTheme: "day",
    standColors: ["#1e5631", "#e8c44d", "#2f4558"],
    turfColors: ["#23783b", "#2b8845"],
    defaultPitch: "GREEN",
    defaultWeather: "WINDY",
    crowdEnergy: 0.85
  },
  {
    id: "gaddafi",
    name: "Gaddafi Stadium",
    city: "Lahore",
    country: "Pakistan",
    boundaryMeters: 73,
    skyTheme: "dusk",
    standColors: ["#1a5634", "#c9a646", "#25322b"],
    turfColors: ["#207436", "#27823e"],
    defaultPitch: "BALANCED",
    defaultWeather: "SUNNY",
    crowdEnergy: 0.92
  },
  {
    id: "dubai",
    name: "Dubai International Stadium",
    city: "Dubai",
    country: "UAE",
    boundaryMeters: 72,
    skyTheme: "night",
    standColors: ["#1f3a52", "#2e7d8c", "#d2a24a"],
    turfColors: ["#1f7236", "#277f3f"],
    defaultPitch: "DUSTY",
    defaultWeather: "DUSK_DEW",
    crowdEnergy: 0.88
  }
];
var INDIA = {
  id: "ind",
  name: "India",
  shortCode: "IND",
  group: "INTL",
  primaryColor: "#1357b8",
  accentColor: "#f2781c",
  homeStadiumId: "wankhede",
  players: [
    mkPlayer("ind_rohit", "Rohit Sharma", "R. Sharma", 45, "BAT", "RHB", "OFF_SPIN", 93, 45, 83, { skinTone: "#ba835a", hairColor: "#1b1512", hairStyle: "short", beardStyle: "full" }, { odiBat: 96, testBat: 90 }),
    mkPlayer("ind_gill", "Shubman Gill", "S. Gill", 77, "BAT", "RHB", "NONE", 92, 40, 89, { skinTone: "#c6936a", hairColor: "#1d1613", hairStyle: "fade", beardStyle: "stubble" }, { odiBat: 95, testBat: 88 }),
    mkPlayer("ind_kohli", "Virat Kohli", "V. Kohli", 18, "BAT", "RHB", "MEDIUM", 95, 42, 93, { skinTone: "#c58f65", hairColor: "#1a1412", hairStyle: "fade", beardStyle: "full" }, { odiBat: 97, testBat: 93 }),
    mkPlayer("ind_jaiswal", "Yashasvi Jaiswal", "Y. Jaiswal", 64, "BAT", "LHB", "LEG_SPIN", 91, 44, 86, { skinTone: "#c7926a", hairColor: "#1b1512", hairStyle: "short", beardStyle: "none" }, { testBat: 93, odiBat: 86 }),
    mkPlayer("ind_sky", "Suryakumar Yadav", "S. Yadav", 63, "BAT", "RHB", "NONE", 95, 38, 88, { skinTone: "#b57b52", hairColor: "#151110", hairStyle: "fade", beardStyle: "full" }, { odiBat: 80, testBat: 72 }),
    mkPlayer("ind_iyer", "Shreyas Iyer", "S. Iyer", 96, "BAT", "RHB", "OFF_SPIN", 89, 44, 87, { skinTone: "#b8825a", hairColor: "#1a1412", hairStyle: "fade", beardStyle: "full" }, { odiBat: 92, testBat: 84 }),
    mkPlayer("ind_rahul", "KL Rahul", "KL Rahul", 1, "WK", "RHB", "NONE", 89, 35, 88, { skinTone: "#c28c64", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" }, { odiBat: 91, testBat: 86 }),
    mkPlayer("ind_pant", "Rishabh Pant", "R. Pant", 17, "WK", "LHB", "NONE", 90, 35, 85, { skinTone: "#c7926b", hairColor: "#191412", hairStyle: "short", beardStyle: "stubble" }, { testBat: 93, odiBat: 86 }),
    mkPlayer("ind_hardik", "Hardik Pandya", "H. Pandya", 33, "ALL", "RHB", "FAST", 89, 85, 91, { skinTone: "#9e6b47", hairColor: "#1c1816", hairStyle: "spiky", beardStyle: "full" }),
    mkPlayer("ind_jadeja", "Ravindra Jadeja", "R. Jadeja", 8, "ALL", "LHB", "LA_SPIN", 83, 88, 97, { skinTone: "#b77f56", hairColor: "#1b1411", hairStyle: "short", beardStyle: "full" }, { testBat: 87, testBowl: 94 }),
    mkPlayer("ind_axar", "Axar Patel", "A. Patel", 20, "ALL", "LHB", "LA_SPIN", 81, 87, 87, { skinTone: "#bc8860", hairColor: "#181412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("ind_bumrah", "Jasprit Bumrah", "J. Bumrah", 93, "BOWL", "RHB", "FAST", 44, 98, 82, { skinTone: "#c4916a", hairColor: "#191411", hairStyle: "fade", beardStyle: "full" }, { testBowl: 98, odiBowl: 97 }),
    mkPlayer("ind_kuldeep", "Kuldeep Yadav", "K. Yadav", 23, "BOWL", "LHB", "LEG_SPIN", 48, 92, 79, { skinTone: "#c18e67", hairColor: "#191411", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ind_arshdeep", "Arshdeep Singh", "A. Singh", 2, "BOWL", "LHB", "SWING", 42, 91, 80, { skinTone: "#c9966f", hairColor: "#1b1512", hairStyle: "bun", beardStyle: "full" }),
    mkPlayer("ind_shami", "Mohammed Shami", "M. Shami", 11, "BOWL", "RHB", "SWING", 42, 93, 79, { skinTone: "#ba845d", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }, { odiBowl: 95, testBowl: 92 }),
    mkPlayer("ind_siraj", "Mohammed Siraj", "M. Siraj", 73, "BOWL", "RHB", "FAST", 40, 90, 81, { skinTone: "#ad774f", hairColor: "#161210", hairStyle: "short", beardStyle: "full" }, { testBowl: 91, odiBowl: 91 }),
    mkPlayer("ind_abhishek", "Abhishek Sharma", "A. Sharma", 4, "ALL", "LHB", "LA_SPIN", 90, 68, 86, { skinTone: "#cfa077", hairColor: "#211916", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ind_tilak", "Tilak Varma", "T. Varma", 9, "BAT", "LHB", "OFF_SPIN", 88, 56, 87, { skinTone: "#b67f56", hairColor: "#181311", hairStyle: "fade", beardStyle: "stubble" })
  ]
};
var AUSTRALIA = {
  id: "aus",
  name: "Australia",
  shortCode: "AUS",
  group: "INTL",
  primaryColor: "#eab826",
  accentColor: "#0f5c35",
  homeStadiumId: "mcg",
  players: [
    mkPlayer("aus_head", "Travis Head", "T. Head", 62, "BAT", "LHB", "OFF_SPIN", 94, 58, 86, { skinTone: "#ecc4a0", hairColor: "#7a4f2b", hairStyle: "short", beardStyle: "mustache" }, { testBat: 89, odiBat: 92 }),
    mkPlayer("aus_marsh", "Mitchell Marsh", "M. Marsh", 8, "ALL", "RHB", "MEDIUM", 90, 74, 84, { skinTone: "#e8bc96", hairColor: "#563922", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("aus_jfm", "Jake Fraser-McGurk", "J. McGurk", 23, "BAT", "RHB", "NONE", 87, 38, 85, { skinTone: "#f0cbb0", hairColor: "#6b4d32", hairStyle: "curly", beardStyle: "none" }),
    mkPlayer("aus_smith", "Steve Smith", "S. Smith", 49, "BAT", "RHB", "LEG_SPIN", 84, 48, 89, { skinTone: "#f0c7a5", hairColor: "#8d6e43", hairStyle: "short", beardStyle: "stubble" }, { testBat: 96, odiBat: 89 }),
    mkPlayer("aus_labuschagne", "Marnus Labuschagne", "M. Labuschagne", 33, "BAT", "RHB", "LEG_SPIN", 80, 56, 90, { skinTone: "#ecc3a0", hairColor: "#6e5034", hairStyle: "short", beardStyle: "none" }, { testBat: 91, odiBat: 85 }),
    mkPlayer("aus_inglis", "Josh Inglis", "J. Inglis", 48, "WK", "RHB", "NONE", 86, 35, 86, { skinTone: "#ecc29e", hairColor: "#4e3927", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("aus_maxwell", "Glenn Maxwell", "G. Maxwell", 32, "ALL", "RHB", "OFF_SPIN", 91, 74, 94, { skinTone: "#ebbf9a", hairColor: "#5f4328", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("aus_green", "Cameron Green", "C. Green", 42, "ALL", "RHB", "FAST", 85, 83, 88, { skinTone: "#f1c9a8", hairColor: "#8d6238", hairStyle: "short", beardStyle: "none" }),
    mkPlayer("aus_cummins", "Pat Cummins", "P. Cummins", 30, "BOWL", "RHB", "FAST", 66, 94, 84, { skinTone: "#e8bd98", hairColor: "#443225", hairStyle: "fade", beardStyle: "stubble" }, { testBowl: 96 }),
    mkPlayer("aus_starc", "Mitchell Starc", "M. Starc", 56, "BOWL", "LHB", "FAST", 62, 95, 80, { skinTone: "#efc6a4", hairColor: "#6b5137", hairStyle: "short", beardStyle: "stubble" }, { odiBowl: 96, testBowl: 93 }),
    mkPlayer("aus_hazlewood", "Josh Hazlewood", "J. Hazlewood", 38, "BOWL", "LHB", "SWING", 44, 93, 81, { skinTone: "#f1c8a8", hairColor: "#7a5937", hairStyle: "short", beardStyle: "stubble" }, { testBowl: 95 }),
    mkPlayer("aus_zampa", "Adam Zampa", "A. Zampa", 88, "BOWL", "RHB", "LEG_SPIN", 46, 92, 82, { skinTone: "#ecc29f", hairColor: "#4f3b2b", hairStyle: "long", beardStyle: "mustache", headband: true })
  ]
};
var ENGLAND = {
  id: "eng",
  name: "England",
  shortCode: "ENG",
  group: "INTL",
  primaryColor: "#c22234",
  accentColor: "#13284d",
  homeStadiumId: "lords",
  players: [
    mkPlayer("eng_salt", "Phil Salt", "P. Salt", 61, "WK", "RHB", "NONE", 91, 35, 86, { skinTone: "#f2ccb0", hairColor: "#765636", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("eng_duckett", "Ben Duckett", "B. Duckett", 17, "BAT", "LHB", "NONE", 88, 35, 84, { skinTone: "#efc8aa", hairColor: "#5c412c", hairStyle: "short", beardStyle: "full" }, { testBat: 88, odiBat: 86 }),
    mkPlayer("eng_brook", "Harry Brook", "H. Brook", 88, "BAT", "RHB", "MEDIUM", 92, 46, 89, { skinTone: "#f3cfb4", hairColor: "#8d653e", hairStyle: "short", beardStyle: "none" }, { testBat: 93, odiBat: 90 }),
    mkPlayer("eng_buttler", "Jos Buttler", "J. Buttler", 63, "WK", "RHB", "NONE", 93, 35, 88, { skinTone: "#efc7a8", hairColor: "#5f4632", hairStyle: "short", beardStyle: "stubble" }, { odiBat: 91 }),
    mkPlayer("eng_root", "Joe Root", "J. Root", 66, "BAT", "RHB", "OFF_SPIN", 85, 62, 89, { skinTone: "#f1cbad", hairColor: "#8a6740", hairStyle: "short", beardStyle: "stubble" }, { testBat: 97, odiBat: 92 }),
    mkPlayer("eng_stokes", "Ben Stokes", "B. Stokes", 55, "ALL", "LHB", "FAST", 86, 84, 92, { skinTone: "#f2c7a4", hairColor: "#b35c2a", hairStyle: "fade", beardStyle: "full" }, { testBat: 89, testBowl: 88 }),
    mkPlayer("eng_jacks", "Will Jacks", "W. Jacks", 22, "ALL", "RHB", "OFF_SPIN", 86, 70, 86, { skinTone: "#f0cab0", hairColor: "#5b422e", hairStyle: "curly", beardStyle: "none" }),
    mkPlayer("eng_curran", "Sam Curran", "S. Curran", 58, "ALL", "LHB", "SWING", 78, 86, 86, { skinTone: "#f1cab0", hairColor: "#76583b", hairStyle: "short", beardStyle: "none" }),
    mkPlayer("eng_bethell", "Jacob Bethell", "J. Bethell", 82, "ALL", "LHB", "LA_SPIN", 84, 68, 88, { skinTone: "#e8c09d", hairColor: "#69492f", hairStyle: "curly", beardStyle: "none" }),
    mkPlayer("eng_archer", "Jofra Archer", "J. Archer", 22, "BOWL", "RHB", "FAST", 58, 94, 86, { skinTone: "#5a3a26", hairColor: "#171210", hairStyle: "curly", beardStyle: "stubble" }),
    mkPlayer("eng_rashid", "Adil Rashid", "A. Rashid", 95, "BOWL", "RHB", "LEG_SPIN", 56, 92, 79, { skinTone: "#be8b62", hairColor: "#1b1512", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("eng_atkinson", "Gus Atkinson", "G. Atkinson", 37, "BOWL", "RHB", "FAST", 60, 89, 80, { skinTone: "#f2ccb0", hairColor: "#5c412a", hairStyle: "short", beardStyle: "stubble" }, { testBowl: 90 })
  ]
};
var SOUTH_AFRICA = {
  id: "rsa",
  name: "South Africa",
  shortCode: "RSA",
  group: "INTL",
  primaryColor: "#0e6b3c",
  accentColor: "#f0b829",
  homeStadiumId: "newlands",
  players: [
    mkPlayer("rsa_qdk", "Quinton de Kock", "Q. de Kock", 12, "WK", "LHB", "NONE", 90, 35, 86, { skinTone: "#edc3a0", hairColor: "#6c4d32", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("rsa_markram", "Aiden Markram", "A. Markram", 4, "BAT", "RHB", "OFF_SPIN", 90, 66, 91, { skinTone: "#ebbf9b", hairColor: "#523822", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("rsa_brevis", "Dewald Brevis", "D. Brevis", 17, "BAT", "RHB", "LEG_SPIN", 86, 54, 86, { skinTone: "#f1c9a8", hairColor: "#7a5a3a", hairStyle: "short", beardStyle: "none" }),
    mkPlayer("rsa_miller", "David Miller", "D. Miller", 10, "BAT", "LHB", "NONE", 91, 38, 92, { skinTone: "#ebbf9b", hairColor: "#4e3723", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("rsa_stubbs", "Tristan Stubbs", "T. Stubbs", 30, "WK", "RHB", "OFF_SPIN", 89, 52, 90, { skinTone: "#f0c7a5", hairColor: "#5c422a", hairStyle: "fade", beardStyle: "none" }),
    mkPlayer("rsa_jansen", "Marco Jansen", "M. Jansen", 70, "ALL", "RHB", "FAST", 76, 90, 84, { skinTone: "#efc6a6", hairColor: "#7b5838", hairStyle: "short", beardStyle: "none" }),
    mkPlayer("rsa_bavuma", "Temba Bavuma", "T. Bavuma", 11, "BAT", "RHB", "NONE", 82, 35, 89, { skinTone: "#4d3221", hairColor: "#161110", hairStyle: "bald", beardStyle: "stubble" }, { testBat: 88, odiBat: 86 }),
    mkPlayer("rsa_maharaj", "Keshav Maharaj", "K. Maharaj", 16, "BOWL", "RHB", "LA_SPIN", 62, 89, 80, { skinTone: "#b8825a", hairColor: "#1a1512", hairStyle: "short", beardStyle: "stubble" }, { testBowl: 92 }),
    mkPlayer("rsa_rabada", "Kagiso Rabada", "K. Rabada", 25, "BOWL", "LHB", "FAST", 52, 95, 84, { skinTone: "#4f3322", hairColor: "#151110", hairStyle: "fade", beardStyle: "stubble" }, { testBowl: 96 }),
    mkPlayer("rsa_nortje", "Anrich Nortje", "A. Nortje", 20, "BOWL", "RHB", "FAST", 42, 92, 78, { skinTone: "#efc7a8", hairColor: "#5a402a", hairStyle: "short", beardStyle: "mustache" }),
    mkPlayer("rsa_ngidi", "Lungi Ngidi", "L. Ngidi", 22, "BOWL", "RHB", "FAST", 44, 88, 76, { skinTone: "#472e1e", hairColor: "#14100e", hairStyle: "short", beardStyle: "stubble" })
  ]
};
var PAKISTAN = {
  id: "pak",
  name: "Pakistan",
  shortCode: "PAK",
  group: "INTL",
  primaryColor: "#146638",
  accentColor: "#90d64f",
  homeStadiumId: "gaddafi",
  players: [
    mkPlayer("pak_saim", "Saim Ayub", "S. Ayub", 63, "ALL", "LHB", "OFF_SPIN", 87, 68, 84, { skinTone: "#be8960", hairColor: "#191412", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("pak_fakhar", "Fakhar Zaman", "F. Zaman", 39, "BAT", "LHB", "NONE", 88, 40, 82, { skinTone: "#c39068", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("pak_babar", "Babar Azam", "B. Azam", 56, "BAT", "RHB", "NONE", 91, 35, 86, { skinTone: "#c6936a", hairColor: "#191411", hairStyle: "fade", beardStyle: "full" }, { odiBat: 94, testBat: 89 }),
    mkPlayer("pak_rizwan", "Mohammad Rizwan", "M. Rizwan", 16, "WK", "RHB", "NONE", 88, 35, 86, { skinTone: "#c8956d", hairColor: "#181311", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("pak_salman", "Salman Ali Agha", "S. Agha", 67, "ALL", "RHB", "OFF_SPIN", 84, 72, 85, { skinTone: "#c18e67", hairColor: "#1c1714", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("pak_shadab", "Shadab Khan", "S. Khan", 7, "ALL", "RHB", "LEG_SPIN", 78, 86, 92, { skinTone: "#c49068", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("pak_nawaz", "Mohammad Nawaz", "M. Nawaz", 21, "ALL", "LHB", "LA_SPIN", 74, 83, 82, { skinTone: "#bf8b62", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("pak_shaheen", "Shaheen Afridi", "S. Afridi", 10, "BOWL", "LHB", "FAST", 58, 94, 80, { skinTone: "#d4a680", hairColor: "#1d1613", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("pak_naseem", "Naseem Shah", "N. Shah", 71, "BOWL", "RHB", "FAST", 48, 91, 81, { skinTone: "#d0a27d", hairColor: "#1a1512", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("pak_abrar", "Abrar Ahmed", "A. Ahmed", 40, "BOWL", "RHB", "LEG_SPIN", 42, 89, 75, { skinTone: "#c5926a", hairColor: "#191412", hairStyle: "short", beardStyle: "full", glasses: true }),
    mkPlayer("pak_faheem", "Faheem Ashraf", "F. Ashraf", 41, "ALL", "LHB", "MEDIUM", 74, 82, 82, { skinTone: "#be8960", hairColor: "#171311", hairStyle: "short", beardStyle: "full" })
  ]
};
var AFGHANISTAN = {
  id: "afg",
  name: "Afghanistan",
  shortCode: "AFG",
  group: "INTL",
  primaryColor: "#0e4d92",
  accentColor: "#d12630",
  homeStadiumId: "dubai",
  players: [
    mkPlayer("afg_gurbaz", "Rahmanullah Gurbaz", "R. Gurbaz", 21, "WK", "RHB", "NONE", 90, 35, 86, { skinTone: "#cc9b72", hairColor: "#191411", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("afg_ibrahim", "Ibrahim Zadran", "I. Zadran", 18, "BAT", "RHB", "NONE", 86, 35, 85, { skinTone: "#c9976f", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }, { odiBat: 90 }),
    mkPlayer("afg_azmat", "Azmatullah Omarzai", "A. Omarzai", 9, "ALL", "RHB", "MEDIUM", 84, 86, 84, { skinTone: "#c5926b", hairColor: "#1a1412", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("afg_nabi", "Mohammad Nabi", "M. Nabi", 7, "ALL", "RHB", "OFF_SPIN", 82, 85, 86, { skinTone: "#be8960", hairColor: "#25201d", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("afg_gulbadin", "Gulbadin Naib", "G. Naib", 14, "ALL", "RHB", "FAST", 78, 82, 84, { skinTone: "#bf8b63", hairColor: "#1c1714", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("afg_darwish", "Darwish Rasooli", "D. Rasooli", 28, "BAT", "RHB", "NONE", 80, 42, 82, { skinTone: "#c7956d", hairColor: "#1b1512", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("afg_rashid", "Rashid Khan", "R. Khan", 19, "BOWL", "RHB", "LEG_SPIN", 76, 97, 90, { skinTone: "#c5926a", hairColor: "#181412", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("afg_noor", "Noor Ahmad", "N. Ahmad", 15, "BOWL", "RHB", "LA_SPIN", 45, 92, 82, { skinTone: "#d1a27c", hairColor: "#1c1714", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("afg_farooqi", "Fazalhaq Farooqi", "F. Farooqi", 5, "BOWL", "RHB", "SWING", 40, 91, 78, { skinTone: "#c7946c", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("afg_mujeeb", "Mujeeb Ur Rahman", "M. Rahman", 88, "BOWL", "RHB", "OFF_SPIN", 46, 89, 77, { skinTone: "#c49068", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("afg_naveen", "Naveen-ul-Haq", "Naveen", 78, "BOWL", "RHB", "MEDIUM", 44, 88, 79, { skinTone: "#c38f67", hairColor: "#191412", hairStyle: "short", beardStyle: "full" })
  ]
};
var NEW_ZEALAND = {
  id: "nzl",
  name: "New Zealand",
  shortCode: "NZL",
  group: "INTL",
  primaryColor: "#1b2025",
  accentColor: "#77c7be",
  homeStadiumId: "mcg",
  players: [
    mkPlayer("nzl_allen", "Finn Allen", "F. Allen", 16, "WK", "RHB", "NONE", 88, 35, 86, { skinTone: "#f2ccb0", hairColor: "#5c412c", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_rachin", "Rachin Ravindra", "R. Ravindra", 8, "ALL", "LHB", "LA_SPIN", 90, 74, 88, { skinTone: "#b8825a", hairColor: "#191412", hairStyle: "curly", beardStyle: "none" }, { odiBat: 93, testBat: 89 }),
    mkPlayer("nzl_conway", "Devon Conway", "D. Conway", 88, "WK", "LHB", "NONE", 87, 35, 84, { skinTone: "#f0c7a8", hairColor: "#5f4632", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_phillips", "Glenn Phillips", "G. Phillips", 23, "ALL", "RHB", "OFF_SPIN", 89, 70, 96, { skinTone: "#efc6a6", hairColor: "#6d4e34", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_chapman", "Mark Chapman", "M. Chapman", 80, "BAT", "LHB", "LA_SPIN", 84, 52, 85, { skinTone: "#e8c29e", hairColor: "#251c17", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_santner", "Mitchell Santner", "M. Santner", 74, "ALL", "LHB", "LA_SPIN", 78, 90, 88, { skinTone: "#f2ccb0", hairColor: "#6c5035", hairStyle: "short", beardStyle: "none", glasses: true }),
    mkPlayer("nzl_bracewell", "Michael Bracewell", "M. Bracewell", 4, "ALL", "LHB", "OFF_SPIN", 80, 80, 85, { skinTone: "#f1c9a8", hairColor: "#614630", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_henry", "Matt Henry", "M. Henry", 21, "BOWL", "RHB", "FAST", 52, 92, 82, { skinTone: "#efc6a4", hairColor: "#5c412b", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("nzl_ferguson", "Lockie Ferguson", "L. Ferguson", 69, "BOWL", "RHB", "FAST", 44, 92, 80, { skinTone: "#edbf9a", hairColor: "#4c3624", hairStyle: "fade", beardStyle: "mustache" }),
    mkPlayer("nzl_jamieson", "Kyle Jamieson", "K. Jamieson", 12, "BOWL", "RHB", "FAST", 60, 90, 80, { skinTone: "#f2ccb0", hairColor: "#785838", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("nzl_sodhi", "Ish Sodhi", "I. Sodhi", 61, "BOWL", "RHB", "LEG_SPIN", 46, 87, 79, { skinTone: "#c39068", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" })
  ]
};
var WEST_INDIES = {
  id: "wi",
  name: "West Indies",
  shortCode: "WI",
  group: "INTL",
  primaryColor: "#7a1f32",
  accentColor: "#e5b832",
  homeStadiumId: "wankhede",
  players: [
    mkPlayer("wi_king", "Brandon King", "B. King", 53, "BAT", "RHB", "NONE", 86, 35, 86, { skinTone: "#5a3a26", hairColor: "#14100e", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("wi_pooran", "Nicholas Pooran", "N. Pooran", 29, "WK", "LHB", "NONE", 94, 35, 88, { skinTone: "#9b6c48", hairColor: "#171311", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("wi_hope", "Shai Hope", "S. Hope", 4, "WK", "RHB", "NONE", 87, 35, 84, { skinTone: "#6c4730", hairColor: "#161210", hairStyle: "short", beardStyle: "stubble" }, { odiBat: 92 }),
    mkPlayer("wi_hetmyer", "Shimron Hetmyer", "S. Hetmyer", 2, "BAT", "LHB", "NONE", 86, 35, 88, { skinTone: "#7d5438", hairColor: "#171210", hairStyle: "spiky", beardStyle: "stubble" }),
    mkPlayer("wi_powell", "Rovman Powell", "R. Powell", 52, "BAT", "RHB", "MEDIUM", 89, 60, 88, { skinTone: "#4f3220", hairColor: "#130f0d", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("wi_russell", "Andre Russell", "A. Russell", 12, "ALL", "RHB", "FAST", 92, 86, 88, { skinTone: "#623f29", hairColor: "#171311", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("wi_holder", "Jason Holder", "J. Holder", 98, "ALL", "RHB", "FAST", 78, 86, 86, { skinTone: "#553724", hairColor: "#14100e", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("wi_hosein", "Akeal Hosein", "A. Hosein", 7, "BOWL", "LHB", "LA_SPIN", 58, 90, 84, { skinTone: "#8d6040", hairColor: "#181412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("wi_motie", "Gudakesh Motie", "G. Motie", 64, "BOWL", "LHB", "LA_SPIN", 54, 88, 80, { skinTone: "#84593b", hairColor: "#161210", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("wi_alzarri", "Alzarri Joseph", "A. Joseph", 8, "BOWL", "RHB", "FAST", 50, 89, 80, { skinTone: "#543523", hairColor: "#14100e", hairStyle: "curly", beardStyle: "stubble" }),
    mkPlayer("wi_shamar", "Shamar Joseph", "S. Joseph", 70, "BOWL", "LHB", "FAST", 44, 90, 78, { skinTone: "#69442d", hairColor: "#151110", hairStyle: "curly", beardStyle: "none" }, { testBowl: 92 })
  ]
};
var SRI_LANKA = {
  id: "sl",
  name: "Sri Lanka",
  shortCode: "SL",
  group: "INTL",
  primaryColor: "#17387a",
  accentColor: "#e8c426",
  homeStadiumId: "eden",
  players: [
    mkPlayer("sl_nissanka", "Pathum Nissanka", "P. Nissanka", 18, "BAT", "RHB", "NONE", 88, 35, 86, { skinTone: "#a6704b", hairColor: "#161210", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("sl_mendis", "Kusal Mendis", "K. Mendis", 13, "WK", "RHB", "NONE", 87, 35, 84, { skinTone: "#a36c48", hairColor: "#171210", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("sl_kamindu", "Kamindu Mendis", "Ka. Mendis", 21, "ALL", "LHB", "OFF_SPIN", 88, 74, 88, { skinTone: "#a56f49", hairColor: "#181311", hairStyle: "short", beardStyle: "stubble" }, { testBat: 92 }),
    mkPlayer("sl_asalanka", "Charith Asalanka", "C. Asalanka", 72, "BAT", "LHB", "OFF_SPIN", 87, 62, 86, { skinTone: "#9e6844", hairColor: "#161210", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("sl_shanaka", "Dasun Shanaka", "D. Shanaka", 7, "ALL", "RHB", "MEDIUM", 84, 76, 86, { skinTone: "#96613e", hairColor: "#171210", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("sl_hasaranga", "Wanindu Hasaranga", "W. Hasaranga", 49, "ALL", "RHB", "LEG_SPIN", 78, 94, 89, { skinTone: "#a36c47", hairColor: "#181311", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("sl_wellalage", "Dunith Wellalage", "D. Wellalage", 9, "ALL", "LHB", "LA_SPIN", 74, 84, 85, { skinTone: "#ad7752", hairColor: "#191412", hairStyle: "short", beardStyle: "none" }),
    mkPlayer("sl_theekshana", "Maheesh Theekshana", "M. Theekshana", 61, "BOWL", "RHB", "OFF_SPIN", 44, 90, 76, { skinTone: "#9f6a45", hairColor: "#171210", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("sl_pathirana", "Matheesha Pathirana", "M. Pathirana", 81, "BOWL", "RHB", "FAST", 38, 93, 78, { skinTone: "#a46d48", hairColor: "#191412", hairStyle: "curly", beardStyle: "none" }),
    mkPlayer("sl_madushanka", "Dilshan Madushanka", "D. Madushanka", 98, "BOWL", "RHB", "SWING", 40, 88, 77, { skinTone: "#9c6642", hairColor: "#161210", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("sl_asitha", "Asitha Fernando", "A. Fernando", 71, "BOWL", "RHB", "FAST", 38, 86, 76, { skinTone: "#9a6541", hairColor: "#151110", hairStyle: "short", beardStyle: "full" })
  ]
};
var BANGLADESH = {
  id: "ban",
  name: "Bangladesh",
  shortCode: "BAN",
  group: "INTL",
  primaryColor: "#0e5a3b",
  accentColor: "#c92a34",
  homeStadiumId: "eden",
  players: [
    mkPlayer("ban_tanzid", "Tanzid Hasan", "T. Hasan", 97, "BAT", "LHB", "NONE", 82, 35, 82, { skinTone: "#b07b54", hairColor: "#181412", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ban_litton", "Litton Das", "L. Das", 16, "WK", "RHB", "NONE", 84, 35, 84, { skinTone: "#b8835c", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("ban_shanto", "Najmul Shanto", "N. Shanto", 99, "BAT", "LHB", "OFF_SPIN", 84, 48, 84, { skinTone: "#b47f57", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("ban_hridoy", "Towhid Hridoy", "T. Hridoy", 77, "BAT", "RHB", "NONE", 84, 40, 86, { skinTone: "#ac7650", hairColor: "#181311", hairStyle: "fade", beardStyle: "stubble" }),
    mkPlayer("ban_shakib", "Shakib Al Hasan", "Shakib", 75, "ALL", "LHB", "LA_SPIN", 82, 87, 84, { skinTone: "#b58059", hairColor: "#1a1512", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ban_jaker", "Jaker Ali", "J. Ali", 18, "WK", "RHB", "NONE", 80, 35, 82, { skinTone: "#ae7952", hairColor: "#171210", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("ban_rishad", "Rishad Hossain", "R. Hossain", 22, "BOWL", "RHB", "LEG_SPIN", 68, 87, 84, { skinTone: "#b27d55", hairColor: "#191412", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ban_taskin", "Taskin Ahmed", "T. Ahmed", 3, "BOWL", "LHB", "FAST", 44, 89, 80, { skinTone: "#bd8861", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" }),
    mkPlayer("ban_fizz", "Mustafizur Rahman", "Mustafizur", 90, "BOWL", "LHB", "SWING", 40, 91, 78, { skinTone: "#a9744d", hairColor: "#171311", hairStyle: "short", beardStyle: "stubble" }),
    mkPlayer("ban_shoriful", "Shoriful Islam", "S. Islam", 47, "BOWL", "LHB", "FAST", 42, 85, 79, { skinTone: "#b07b54", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
    mkPlayer("ban_tanzim", "Tanzim Sakib", "T. Sakib", 41, "BOWL", "RHB", "FAST", 52, 86, 82, { skinTone: "#b58058", hairColor: "#181412", hairStyle: "short", beardStyle: "stubble" })
  ]
};
var EXTRA_STARS = {
  ind_dhoni: mkPlayer("ind_dhoni", "MS Dhoni", "MS Dhoni", 7, "WK", "RHB", "NONE", 90, 35, 92, { skinTone: "#b07850", hairColor: "#1a1512", hairStyle: "short", beardStyle: "stubble" }),
  ind_gaikwad: mkPlayer("ind_gaikwad", "Ruturaj Gaikwad", "R. Gaikwad", 31, "BAT", "RHB", "NONE", 90, 35, 86, { skinTone: "#b68058", hairColor: "#191411", hairStyle: "fade", beardStyle: "full" }),
  ind_rinku: mkPlayer("ind_rinku", "Rinku Singh", "R. Singh", 35, "BAT", "LHB", "NONE", 89, 38, 90, { skinTone: "#c18d65", hairColor: "#1a1412", hairStyle: "short", beardStyle: "stubble" }),
  ind_patidar: mkPlayer("ind_patidar", "Rajat Patidar", "R. Patidar", 97, "BAT", "RHB", "NONE", 89, 36, 86, { skinTone: "#c48f67", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" }),
  ind_bhuvi: mkPlayer("ind_bhuvi", "Bhuvneshwar Kumar", "B. Kumar", 15, "BOWL", "RHB", "SWING", 48, 89, 80, { skinTone: "#c6936a", hairColor: "#191412", hairStyle: "short", beardStyle: "stubble" }),
  ind_samson: mkPlayer("ind_samson", "Sanju Samson", "S. Samson", 9, "WK", "RHB", "NONE", 90, 35, 87, { skinTone: "#a8704a", hairColor: "#171210", hairStyle: "short", beardStyle: "full" }),
  ind_kishan: mkPlayer("ind_kishan", "Ishan Kishan", "I. Kishan", 32, "WK", "LHB", "NONE", 89, 35, 85, { skinTone: "#c48f67", hairColor: "#1a1512", hairStyle: "short", beardStyle: "stubble" }),
  ind_varun: mkPlayer("ind_varun", "Varun Chakaravarthy", "V. Chakaravarthy", 29, "BOWL", "RHB", "LEG_SPIN", 40, 93, 78, { skinTone: "#9e6944", hairColor: "#161210", hairStyle: "short", beardStyle: "full" }),
  ind_dube: mkPlayer("ind_dube", "Shivam Dube", "S. Dube", 25, "ALL", "LHB", "MEDIUM", 88, 66, 78, { skinTone: "#c58f67", hairColor: "#1a1412", hairStyle: "short", beardStyle: "full" }),
  ind_krunal: mkPlayer("ind_krunal", "Krunal Pandya", "K. Pandya", 24, "ALL", "LHB", "LA_SPIN", 78, 83, 86, { skinTone: "#a5724c", hairColor: "#1b1512", hairStyle: "fade", beardStyle: "full" }),
  ind_jitesh: mkPlayer("ind_jitesh", "Jitesh Sharma", "J. Sharma", 99, "WK", "RHB", "NONE", 84, 35, 85, { skinTone: "#bd8760", hairColor: "#191412", hairStyle: "fade", beardStyle: "full" }),
  ind_venky: mkPlayer("ind_venky", "Venkatesh Iyer", "V. Iyer", 25, "ALL", "LHB", "MEDIUM", 87, 64, 83, { skinTone: "#ba835a", hairColor: "#1b1512", hairStyle: "short", beardStyle: "stubble" }),
  ind_padikkal: mkPlayer("ind_padikkal", "Devdutt Padikkal", "D. Padikkal", 37, "BAT", "LHB", "NONE", 84, 35, 82, { skinTone: "#c48f67", hairColor: "#181311", hairStyle: "short", beardStyle: "stubble" }),
  ind_yashdayal: mkPlayer("ind_yashdayal", "Yash Dayal", "Y. Dayal", 13, "BOWL", "LHB", "SWING", 40, 86, 79, { skinTone: "#bf8b62", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
  aus_david: mkPlayer("aus_david", "Tim David", "T. David", 85, "BAT", "RHB", "OFF_SPIN", 89, 50, 88, { skinTone: "#eac09d", hairColor: "#563c26", hairStyle: "short", beardStyle: "stubble" }),
  wi_shepherd: mkPlayer("wi_shepherd", "Romario Shepherd", "R. Shepherd", 16, "ALL", "RHB", "FAST", 82, 83, 83, { skinTone: "#5d3b26", hairColor: "#151110", hairStyle: "fade", beardStyle: "full" }),
  nzl_boult: mkPlayer("nzl_boult", "Trent Boult", "T. Boult", 18, "BOWL", "RHB", "SWING", 46, 93, 84, { skinTone: "#efc7a6", hairColor: "#694e34", hairStyle: "short", beardStyle: "stubble" }),
  ind_dchahar: mkPlayer("ind_dchahar", "Deepak Chahar", "D. Chahar", 90, "BOWL", "RHB", "SWING", 58, 86, 79, { skinTone: "#c8956e", hairColor: "#1b1512", hairStyle: "short", beardStyle: "stubble" }),
  ind_shardul: mkPlayer("ind_shardul", "Shardul Thakur", "S. Thakur", 54, "ALL", "RHB", "MEDIUM", 68, 84, 81, { skinTone: "#be8960", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }),
  wi_narine: mkPlayer("wi_narine", "Sunil Narine", "S. Narine", 74, "ALL", "LHB", "OFF_SPIN", 84, 94, 82, { skinTone: "#a0704c", hairColor: "#181412", hairStyle: "spiky", beardStyle: "stubble" }),
  ind_rahane: mkPlayer("ind_rahane", "Ajinkya Rahane", "A. Rahane", 27, "BAT", "RHB", "NONE", 86, 35, 87, { skinTone: "#c58f65", hairColor: "#1a1412", hairStyle: "short", beardStyle: "stubble" }),
  ind_harshit: mkPlayer("ind_harshit", "Harshit Rana", "H. Rana", 22, "BOWL", "RHB", "FAST", 52, 88, 80, { skinTone: "#c28c64", hairColor: "#1a1512", hairStyle: "fade", beardStyle: "full" }),
  ind_ramandeep: mkPlayer("ind_ramandeep", "Ramandeep Singh", "Ra. Singh", 19, "ALL", "RHB", "MEDIUM", 80, 74, 90, { skinTone: "#c6936a", hairColor: "#1b1512", hairStyle: "short", beardStyle: "full" }),
  rsa_klaasen: mkPlayer("rsa_klaasen", "Heinrich Klaasen", "H. Klaasen", 45, "WK", "RHB", "NONE", 94, 35, 87, { skinTone: "#efc7a8", hairColor: "#7a5937", hairStyle: "short", beardStyle: "full" }),
  ind_nitish: mkPlayer("ind_nitish", "Nitish Kumar Reddy", "N. Reddy", 88, "ALL", "RHB", "MEDIUM", 86, 76, 86, { skinTone: "#b68058", hairColor: "#181311", hairStyle: "fade", beardStyle: "stubble" }),
  eng_livingstone: mkPlayer("eng_livingstone", "Liam Livingstone", "L. Livingstone", 23, "ALL", "RHB", "LEG_SPIN", 88, 72, 88, { skinTone: "#f1c9a8", hairColor: "#6d4e34", hairStyle: "short", beardStyle: "stubble" }),
  ind_harshal: mkPlayer("ind_harshal", "Harshal Patel", "H. Patel", 36, "BOWL", "RHB", "MEDIUM", 56, 89, 80, { skinTone: "#b9835c", hairColor: "#1a1412", hairStyle: "short", beardStyle: "full" }),
  ind_parag: mkPlayer("ind_parag", "Riyan Parag", "R. Parag", 5, "ALL", "RHB", "LEG_SPIN", 87, 68, 87, { skinTone: "#c5926a", hairColor: "#1b1512", hairStyle: "curly", beardStyle: "stubble" }),
  ind_jurel: mkPlayer("ind_jurel", "Dhruv Jurel", "D. Jurel", 21, "WK", "RHB", "NONE", 84, 35, 86, { skinTone: "#c18e67", hairColor: "#191411", hairStyle: "short", beardStyle: "stubble" }),
  ind_bishnoi: mkPlayer("ind_bishnoi", "Ravi Bishnoi", "R. Bishnoi", 56, "BOWL", "RHB", "LEG_SPIN", 45, 91, 88, { skinTone: "#c8956d", hairColor: "#1b1512", hairStyle: "short", beardStyle: "none" }),
  ind_sandeep: mkPlayer("ind_sandeep", "Sandeep Sharma", "S. Sharma", 52, "BOWL", "RHB", "SWING", 42, 87, 79, { skinTone: "#c48f67", hairColor: "#1a1412", hairStyle: "short", beardStyle: "full" }),
  ind_natarajan: mkPlayer("ind_natarajan", "T Natarajan", "T. Natarajan", 44, "BOWL", "LHB", "SWING", 38, 88, 78, { skinTone: "#9e6944", hairColor: "#161210", hairStyle: "short", beardStyle: "full" }),
  ind_prabhsimran: mkPlayer("ind_prabhsimran", "Prabhsimran Singh", "P. Singh", 84, "WK", "RHB", "NONE", 85, 35, 82, { skinTone: "#c9966f", hairColor: "#1a1512", hairStyle: "fade", beardStyle: "full" }),
  aus_stoinis: mkPlayer("aus_stoinis", "Marcus Stoinis", "M. Stoinis", 17, "ALL", "RHB", "MEDIUM", 88, 80, 86, { skinTone: "#e8bc96", hairColor: "#4c3624", hairStyle: "short", beardStyle: "full" }),
  ind_chahal: mkPlayer("ind_chahal", "Yuzvendra Chahal", "Y. Chahal", 3, "BOWL", "RHB", "LEG_SPIN", 40, 92, 77, { skinTone: "#c6936a", hairColor: "#1a1412", hairStyle: "short", beardStyle: "stubble" }),
  aus_warner: mkPlayer("aus_warner", "David Warner", "D. Warner", 31, "BAT", "LHB", "NONE", 88, 35, 90, { skinTone: "#f0c7a5", hairColor: "#765636", hairStyle: "short", beardStyle: "stubble" }),
  ind_shashank: mkPlayer("ind_shashank", "Shashank Singh", "Sh. Singh", 19, "BAT", "RHB", "MEDIUM", 86, 56, 84, { skinTone: "#c18e67", hairColor: "#191411", hairStyle: "short", beardStyle: "full" }),
  ind_sudharsan: mkPlayer("ind_sudharsan", "Sai Sudharsan", "S. Sudharsan", 23, "BAT", "LHB", "LEG_SPIN", 90, 44, 86, { skinTone: "#b07a52", hairColor: "#171210", hairStyle: "short", beardStyle: "stubble" }),
  ind_tewatia: mkPlayer("ind_tewatia", "Rahul Tewatia", "R. Tewatia", 14, "ALL", "LHB", "LEG_SPIN", 82, 74, 82, { skinTone: "#c58f65", hairColor: "#1b1512", hairStyle: "short", beardStyle: "stubble" }),
  ind_sundar: mkPlayer("ind_sundar", "Washington Sundar", "W. Sundar", 5, "ALL", "LHB", "OFF_SPIN", 80, 86, 84, { skinTone: "#a8704a", hairColor: "#171210", hairStyle: "short", beardStyle: "stubble" }),
  ind_prasidh: mkPlayer("ind_prasidh", "Prasidh Krishna", "P. Krishna", 24, "BOWL", "RHB", "FAST", 40, 88, 79, { skinTone: "#ae7850", hairColor: "#181311", hairStyle: "short", beardStyle: "full" }),
  ind_badoni: mkPlayer("ind_badoni", "Ayush Badoni", "A. Badoni", 3, "BAT", "RHB", "OFF_SPIN", 84, 52, 85, { skinTone: "#c8956d", hairColor: "#1a1512", hairStyle: "short", beardStyle: "none" }),
  ind_mayank: mkPlayer("ind_mayank", "Mayank Yadav", "M. Yadav", 81, "BOWL", "RHB", "FAST", 40, 91, 79, { skinTone: "#c28c64", hairColor: "#1a1512", hairStyle: "fade", beardStyle: "stubble" }),
  ind_avesh: mkPlayer("ind_avesh", "Avesh Khan", "A. Khan", 65, "BOWL", "RHB", "FAST", 42, 87, 78, { skinTone: "#bc8860", hairColor: "#1a1412", hairStyle: "short", beardStyle: "full" }),
  ind_ashutosh: mkPlayer("ind_ashutosh", "Ashutosh Sharma", "A. Sharma", 77, "BAT", "RHB", "NONE", 85, 38, 84, { skinTone: "#c18e67", hairColor: "#191412", hairStyle: "short", beardStyle: "full" }),
  ind_khaleel: mkPlayer("ind_khaleel", "Khaleel Ahmed", "K. Ahmed", 71, "BOWL", "RHB", "SWING", 38, 87, 78, { skinTone: "#bc8860", hairColor: "#1a1512", hairStyle: "short", beardStyle: "full" }),
  aus_ellis: mkPlayer("aus_ellis", "Nathan Ellis", "N. Ellis", 12, "BOWL", "RHB", "FAST", 44, 88, 82, { skinTone: "#f1c9a8", hairColor: "#6d4e34", hairStyle: "short", beardStyle: "stubble" })
};
var ALL_INTL_MAP = Object.fromEntries([
  ...INDIA.players.map((p) => [p.id, p]),
  ...AUSTRALIA.players.map((p) => [p.id, p]),
  ...ENGLAND.players.map((p) => [p.id, p]),
  ...SOUTH_AFRICA.players.map((p) => [p.id, p]),
  ...PAKISTAN.players.map((p) => [p.id, p]),
  ...AFGHANISTAN.players.map((p) => [p.id, p]),
  ...NEW_ZEALAND.players.map((p) => [p.id, p]),
  ...WEST_INDIES.players.map((p) => [p.id, p]),
  ...SRI_LANKA.players.map((p) => [p.id, p]),
  ...BANGLADESH.players.map((p) => [p.id, p]),
  ...Object.entries(EXTRA_STARS)
]);
var pick = (...ids) => ids.map((id) => ALL_INTL_MAP[id]).filter(Boolean);
var IPL_TEAMS = [
  {
    id: "ipl_rcb",
    name: "Royal Challengers Bengaluru",
    shortCode: "RCB",
    group: "IPL",
    primaryColor: "#b51e28",
    accentColor: "#181c24",
    homeStadiumId: "chinnaswamy",
    players: pick("ind_kohli", "eng_salt", "ind_patidar", "ind_padikkal", "ind_venky", "ind_jitesh", "ind_krunal", "aus_david", "wi_shepherd", "eng_bethell", "aus_hazlewood", "ind_bhuvi", "ind_yashdayal")
  },
  {
    id: "ipl_mi",
    name: "Mumbai Indians",
    shortCode: "MI",
    group: "IPL",
    primaryColor: "#0e4c9c",
    accentColor: "#e5b12d",
    homeStadiumId: "wankhede",
    players: pick("ind_rohit", "rsa_qdk", "ind_sky", "ind_tilak", "ind_hardik", "eng_jacks", "nzl_santner", "ind_shardul", "ind_dchahar", "nzl_boult", "ind_bumrah")
  },
  {
    id: "ipl_csk",
    name: "Chennai Super Kings",
    shortCode: "CSK",
    group: "IPL",
    primaryColor: "#e8b617",
    accentColor: "#0f4c81",
    homeStadiumId: "eden",
    players: pick("ind_gaikwad", "ind_samson", "ind_dube", "rsa_brevis", "ind_dhoni", "afg_noor", "wi_hosein", "aus_ellis", "nzl_henry", "ind_khaleel", "ind_ramandeep")
  },
  {
    id: "ipl_kkr",
    name: "Kolkata Knight Riders",
    shortCode: "KKR",
    group: "IPL",
    primaryColor: "#3a225d",
    accentColor: "#d9b343",
    homeStadiumId: "eden",
    players: pick("ind_rahane", "wi_narine", "nzl_allen", "nzl_rachin", "aus_green", "ind_rinku", "wi_powell", "ind_ramandeep", "ind_varun", "sl_pathirana", "ind_harshit", "ban_fizz")
  },
  {
    id: "ipl_srh",
    name: "Sunrisers Hyderabad",
    shortCode: "SRH",
    group: "IPL",
    primaryColor: "#e25c1d",
    accentColor: "#19191b",
    homeStadiumId: "wankhede",
    players: pick("aus_head", "ind_abhishek", "ind_kishan", "rsa_klaasen", "ind_nitish", "eng_livingstone", "sl_kamindu", "aus_cummins", "ind_harshal", "ind_sandeep", "ind_natarajan")
  },
  {
    id: "ipl_rr",
    name: "Rajasthan Royals",
    shortCode: "RR",
    group: "IPL",
    primaryColor: "#c41e7e",
    accentColor: "#16357a",
    homeStadiumId: "wankhede",
    players: pick("ind_jaiswal", "ind_parag", "ind_jurel", "wi_hetmyer", "ind_jadeja", "eng_curran", "eng_archer", "ind_bishnoi", "ind_sandeep", "ind_khaleel", "ind_yashdayal")
  },
  {
    id: "ipl_dc",
    name: "Delhi Capitals",
    shortCode: "DC",
    group: "IPL",
    primaryColor: "#17479e",
    accentColor: "#d71920",
    homeStadiumId: "chinnaswamy",
    players: pick("ind_rahul", "eng_duckett", "sl_nissanka", "rsa_stubbs", "rsa_miller", "ind_ashutosh", "ind_axar", "aus_starc", "ind_kuldeep", "rsa_ngidi", "nzl_jamieson", "ind_natarajan")
  },
  {
    id: "ipl_pbks",
    name: "Punjab Kings",
    shortCode: "PBKS",
    group: "IPL",
    primaryColor: "#c9232c",
    accentColor: "#e3c471",
    homeStadiumId: "mcg",
    players: pick("ind_prabhsimran", "aus_warner", "ind_iyer", "ind_shashank", "aus_stoinis", "rsa_jansen", "afg_azmat", "ind_arshdeep", "ind_chahal", "nzl_ferguson", "ind_harshal")
  },
  {
    id: "ipl_gt",
    name: "Gujarat Titans",
    shortCode: "GT",
    group: "IPL",
    primaryColor: "#1d2f4d",
    accentColor: "#d0ad58",
    homeStadiumId: "wankhede",
    players: pick("ind_gill", "ind_sudharsan", "eng_buttler", "nzl_phillips", "ind_tewatia", "ind_sundar", "wi_holder", "afg_rashid", "rsa_rabada", "ind_siraj", "ind_prasidh")
  },
  {
    id: "ipl_lsg",
    name: "Lucknow Super Giants",
    shortCode: "LSG",
    group: "IPL",
    primaryColor: "#0057a8",
    accentColor: "#f37021",
    homeStadiumId: "eden",
    players: pick("aus_marsh", "rsa_markram", "wi_pooran", "ind_pant", "aus_inglis", "ind_badoni", "sl_hasaranga", "ind_shami", "rsa_nortje", "ind_mayank", "ind_avesh", "ind_bishnoi")
  }
];
var BBL_TEAMS = [
  {
    id: "bbl_stars",
    name: "Melbourne Stars",
    shortCode: "STA",
    group: "BBL",
    primaryColor: "#157d3e",
    accentColor: "#111613",
    homeStadiumId: "mcg",
    players: pick("aus_maxwell", "aus_marsh", "aus_zampa", "eng_duckett", "pak_salman", "nzl_phillips", "aus_cummins", "wi_powell", "rsa_miller", "aus_hazlewood", "aus_inglis")
  },
  {
    id: "bbl_scorchers",
    name: "Perth Scorchers",
    shortCode: "SCO",
    group: "BBL",
    primaryColor: "#d9581a",
    accentColor: "#161618",
    homeStadiumId: "mcg",
    players: pick("aus_inglis", "aus_marsh", "nzl_allen", "aus_starc", "aus_hazlewood", "eng_jacks", "aus_jfm", "rsa_nortje", "aus_green", "sl_mendis", "aus_labuschagne")
  },
  {
    id: "bbl_sixers",
    name: "Sydney Sixers",
    shortCode: "SIX",
    group: "BBL",
    primaryColor: "#c92d72",
    accentColor: "#1c1824",
    homeStadiumId: "mcg",
    players: pick("aus_smith", "eng_salt", "wi_hosein", "nzl_conway", "aus_labuschagne", "aus_zampa", "eng_curran", "aus_starc", "rsa_jansen", "aus_jfm", "aus_maxwell")
  },
  {
    id: "bbl_heat",
    name: "Brisbane Heat",
    shortCode: "HEA",
    group: "BBL",
    primaryColor: "#0e7c85",
    accentColor: "#141c1d",
    homeStadiumId: "mcg",
    players: pick("aus_labuschagne", "aus_jfm", "aus_head", "nzl_santner", "eng_brook", "wi_hetmyer", "pak_shaheen", "aus_hazlewood", "aus_cummins", "rsa_ngidi", "aus_zampa")
  }
];
var BUILT_IN_TEAMS = [
  INDIA,
  AUSTRALIA,
  ENGLAND,
  SOUTH_AFRICA,
  PAKISTAN,
  AFGHANISTAN,
  NEW_ZEALAND,
  WEST_INDIES,
  SRI_LANKA,
  BANGLADESH,
  ...IPL_TEAMS,
  ...BBL_TEAMS
];
function getRatingKey(format) {
  if (format === "TEST") return "test";
  if (format === "ODI") return "odi";
  return "t20";
}
function getStadiumById(id) {
  return STADIUMS.find((s) => s.id === id) ?? STADIUMS[0];
}
function getTeamById(id, customTeams = []) {
  return customTeams.find((t) => t.id === id) ?? BUILT_IN_TEAMS.find((t) => t.id === id) ?? BUILT_IN_TEAMS[0];
}

// src/game/physics.ts
function getEnvironmentModifiers(weather, pitch) {
  let swingMultiplier = 1;
  let spinMultiplier = 1;
  let bounceMultiplier = 1;
  let outfieldSpeed = 1;
  let catchPenalty = 0;
  let windDriftDeg = 0;
  let variableBounce = 0.05;
  switch (weather) {
    case "SUNNY":
      outfieldSpeed = 1.08;
      break;
    case "OVERCAST":
      swingMultiplier = 1.65;
      bounceMultiplier = 1.02;
      break;
    case "DUSK_DEW":
      swingMultiplier = 1.25;
      spinMultiplier = 0.85;
      outfieldSpeed = 1.12;
      catchPenalty = 0.09;
      break;
    case "DRIZZLE":
      swingMultiplier = 1.45;
      spinMultiplier = 0.72;
      outfieldSpeed = 0.84;
      catchPenalty = 0.16;
      break;
    case "WINDY":
      swingMultiplier = 1.38;
      windDriftDeg = 9;
      break;
  }
  switch (pitch) {
    case "GREEN":
      swingMultiplier *= 1.3;
      bounceMultiplier *= 1.12;
      variableBounce = 0.1;
      break;
    case "DUSTY":
      spinMultiplier *= 1.65;
      bounceMultiplier *= 0.84;
      variableBounce = 0.14;
      break;
    case "HARD":
      bounceMultiplier *= 1.15;
      outfieldSpeed *= 1.06;
      variableBounce = 0.04;
      break;
    case "CRACKED":
      spinMultiplier *= 1.45;
      variableBounce = 0.25;
      break;
    case "BALANCED":
      break;
  }
  return {
    swingMultiplier,
    spinMultiplier,
    bounceMultiplier,
    outfieldSpeed,
    catchPenalty,
    windDriftDeg,
    variableBounce
  };
}
function isSpinner(style) {
  return style === "OFF_SPIN" || style === "LEG_SPIN" || style === "LA_SPIN";
}
function generateDelivery(bowler, weather, pitch, difficulty, format, forced, rng = Math.random) {
  const env = getEnvironmentModifiers(weather, pitch);
  const rk = getRatingKey(format);
  const bowlSkill = bowler.ratings[rk].bowl / 100;
  const spinBowler = isSpinner(bowler.bowlStyle);
  const diffScale = difficulty === "EASY" ? 0.68 : difficulty === "MEDIUM" ? 0.94 : 1.24;
  const speedScale = difficulty === "EASY" ? 0.86 : difficulty === "MEDIUM" ? 1 : 1.1;
  const types = spinBowler ? ["OFF_SPIN", "LEG_SPIN", "GOOGLY", "STOCK", "SLOWER"] : bowler.bowlStyle === "SWING" ? ["INSWINGER", "OUTSWINGER", "STOCK", "YORKER", "OFF_CUTTER"] : ["STOCK", "YORKER", "BOUNCER", "INSWINGER", "OUTSWINGER", "SLOWER"];
  const type = forced?.type ?? types[Math.floor(rng() * types.length)];
  let speedKmh = (spinBowler ? 84 + rng() * 14 : 132 + bowlSkill * 16 + (rng() - 0.5) * 10) * speedScale;
  let line = (rng() - 0.5) * 1.15;
  let length = 0.25 + rng() * 0.55;
  let swingFactor = 0;
  let spinFactor = 0;
  let bounceHeight = env.bounceMultiplier;
  switch (type) {
    case "YORKER":
      length = 0.04 + rng() * 0.12;
      line = (rng() - 0.5) * 0.35;
      speedKmh += spinBowler ? 4 : 5;
      swingFactor = (rng() - 0.5) * 0.22 * env.swingMultiplier;
      break;
    case "BOUNCER":
      length = 0.78 + rng() * 0.18;
      bounceHeight *= 1.32;
      speedKmh += 3;
      break;
    case "INSWINGER":
      swingFactor = -0.58 * env.swingMultiplier * bowlSkill * diffScale;
      line = 0.22 + rng() * 0.38;
      break;
    case "OUTSWINGER":
      swingFactor = 0.58 * env.swingMultiplier * bowlSkill * diffScale;
      line = -0.15 + rng() * 0.35;
      break;
    case "OFF_CUTTER":
      spinFactor = -0.45 * env.spinMultiplier * bowlSkill;
      speedKmh -= 11;
      break;
    case "OFF_SPIN":
      spinFactor = -0.68 * env.spinMultiplier * bowlSkill * diffScale;
      length = 0.22 + rng() * 0.34;
      break;
    case "LEG_SPIN":
      spinFactor = 0.74 * env.spinMultiplier * bowlSkill * diffScale;
      length = 0.24 + rng() * 0.34;
      break;
    case "GOOGLY":
      spinFactor = -0.66 * env.spinMultiplier * bowlSkill * diffScale;
      speedKmh += 2;
      break;
    case "SLOWER":
      speedKmh -= spinBowler ? 8 : 22;
      bounceHeight *= 0.88;
      break;
    case "STOCK":
      swingFactor = (rng() - 0.5) * 0.18 * env.swingMultiplier;
      spinFactor = (rng() - 0.5) * (spinBowler ? 0.45 : 0.15) * env.spinMultiplier;
      break;
  }
  if (forced?.line !== void 0) line = forced.line;
  if (forced?.length !== void 0) length = forced.length;
  if (forced?.speedKmh !== void 0) speedKmh = forced.speedKmh;
  const isNoBall = !forced && rng() < 0.025;
  const wideLineThreshold = format === "TEST" ? 1.04 : 0.9;
  const isWide = !forced && Math.abs(line) > wideLineThreshold;
  const pitchBounceT = 0.5 + length * 0.32;
  return {
    type,
    line: Math.max(-1.1, Math.min(1.1, line)),
    length: Math.max(0.02, Math.min(0.98, length)),
    speedKmh: Math.round(Math.max(72, Math.min(156, speedKmh))),
    swingFactor: Math.max(-1.15, Math.min(1.15, swingFactor)),
    spinFactor: Math.max(-1.15, Math.min(1.15, spinFactor)),
    bounceHeight: Math.max(0.65, Math.min(1.65, bounceHeight)),
    pitchBounceT: Math.max(0.46, Math.min(0.88, pitchBounceT)),
    isNoBall,
    isWide
  };
}
function sampleDeliveryPosition(delivery, t) {
  const clamped = Math.max(0, Math.min(1.25, t));
  const releaseX = delivery.line * 0.28;
  const bounceT = delivery.pitchBounceT;
  if (clamped <= bounceT) {
    const u2 = clamped / bounceT;
    const airSwing = delivery.swingFactor * 0.36 * u2 * u2;
    const x2 = releaseX + (delivery.line - releaseX) * u2 + airSwing;
    const releaseH = 2.05;
    const arc = Math.sin(u2 * Math.PI) * (delivery.speedKmh < 105 ? 0.85 : 0.22);
    const z2 = Math.max(0, releaseH * (1 - u2 * u2) + arc);
    return { x: x2, z: z2, hasBounced: false };
  }
  const u = (clamped - bounceT) / Math.max(0.08, 1 - bounceT);
  const swingAtBounce = delivery.swingFactor * 0.36;
  const xAtBounce = delivery.line + swingAtBounce;
  const seamTurn = delivery.spinFactor * 0.42 * u;
  const x = xAtBounce + seamTurn;
  const apex = (0.48 + delivery.length * 1.15) * delivery.bounceHeight;
  const z = Math.max(0, apex * (4 * u * (1 - u * 0.62)));
  return { x, z, hasBounced: true };
}
function buildUltraEdgeWave(spike, rng) {
  const points = [];
  for (let i = 0; i < 40; i++) {
    const base = (rng() - 0.5) * 0.08;
    if (spike && i >= 18 && i <= 23) {
      const dist = Math.abs(i - 20.5);
      points.push(base + (1 - dist / 3) * (i % 2 === 0 ? 0.92 : -0.88));
    } else {
      points.push(base);
    }
  }
  return points;
}
function generateDRSReview(appealType, delivery, actualEdge, onFieldDecision, batterName, bowlerName, rng = Math.random, shotOffered = true) {
  const sampleAtCrease = sampleDeliveryPosition(delivery, 1);
  const sampleAtStumps = sampleDeliveryPosition(delivery, 1.14);
  const absImpact = Math.abs(sampleAtCrease.x);
  const absStumps = Math.abs(sampleAtStumps.x);
  const pitching = delivery.line < -0.44 ? "OUTSIDE_LEG" : delivery.line > 0.44 ? "OUTSIDE_OFF" : "IN_LINE";
  const impact = absImpact <= 0.24 ? "IN_LINE" : absImpact <= 0.36 ? "UMPIRES_CALL" : sampleAtCrease.x > 0 ? "OUTSIDE_OFF" : "OUTSIDE_LEG";
  let wickets = "MISSING";
  if (absStumps <= 0.165 && sampleAtStumps.z <= 0.72) {
    wickets = "HITTING";
  } else if (absStumps <= 0.24 && sampleAtStumps.z <= 0.8) {
    wickets = "UMPIRES_CALL";
  }
  let finalDecision = onFieldDecision;
  let isUmpiresCall = false;
  if (appealType === "CAUGHT_BEHIND") {
    finalDecision = actualEdge ? "OUT" : "NOT_OUT";
  } else {
    const illegalOutsideOff = shotOffered && impact === "OUTSIDE_OFF";
    if (actualEdge || pitching === "OUTSIDE_LEG" || illegalOutsideOff || impact === "OUTSIDE_LEG" || wickets === "MISSING") {
      finalDecision = "NOT_OUT";
    } else if (shotOffered && impact === "UMPIRES_CALL" || wickets === "UMPIRES_CALL") {
      finalDecision = onFieldDecision;
      isUmpiresCall = true;
    } else {
      finalDecision = "OUT";
    }
  }
  const ballPath = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p = sampleDeliveryPosition(delivery, t);
    ballPath.push({ x: p.x, y: t, z: p.z });
  }
  const projectedPath = [];
  for (let i = 0; i <= 6; i++) {
    const t = 1 + i * 0.035;
    const p = sampleDeliveryPosition(delivery, t);
    projectedPath.push({ x: p.x, y: t, z: p.z });
  }
  return {
    id: `drs_${Date.now()}_${Math.floor(rng() * 9999)}`,
    appealType,
    onFieldDecision,
    finalDecision,
    isUmpiresCall,
    pitching,
    impact,
    wickets,
    ultraEdgeSpike: actualEdge,
    spikeSeries: buildUltraEdgeWave(actualEdge, rng),
    ballPath,
    projectedPath,
    batterName,
    bowlerName
  };
}
function resolveBallOutcome(input) {
  const {
    delivery,
    shotType,
    timingDeltaSec,
    batter,
    bowler,
    stadium,
    weather,
    pitch,
    format,
    difficulty = "MEDIUM",
    freeHit = false,
    powerplayActive = false,
    bouncersThisOver = 0
  } = input;
  const rng = input.rng ?? Math.random;
  const env = getEnvironmentModifiers(weather, pitch);
  const rk = getRatingKey(format);
  const batSkill = batter.ratings[rk].bat / 100;
  const creasePos = sampleDeliveryPosition(delivery, 1);
  const stumpPos = sampleDeliveryPosition(delivery, 1.12);
  const isBouncer = delivery.type === "BOUNCER";
  const maxBouncersPerOver = format === "T20" ? 1 : 2;
  const tag = (o) => isBouncer ? { ...o, isBouncer: true } : o;
  if (delivery.isWide && timingDeltaSec === null) {
    return tag({
      runs: 0,
      extras: 1,
      extraType: "WIDE",
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing: "MISS",
      shotType,
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: freeHit ? "Wide ball! Free Hit carries over to the next delivery." : "Wide ball! Drifts down the tramline.",
      drsAvailable: false
    });
  }
  if (isBouncer && timingDeltaSec === null && stumpPos.z >= 1.38) {
    if (bouncersThisOver >= maxBouncersPerOver) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: "NO_BALL",
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: "NONE",
        timing: "MISS",
        shotType: "DEFEND",
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: "No ball! Exceeds bouncer limit for the over \u2014 Free Hit next!",
        drsAvailable: false
      });
    }
    if (stumpPos.z >= 1.52) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: "WIDE",
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: "NONE",
        timing: "MISS",
        shotType: "DEFEND",
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: freeHit ? "Wide for height! Free Hit carries over." : "Wide! Bouncer sailed over the batter\u2019s head.",
        drsAvailable: false
      });
    }
  }
  if (timingDeltaSec === null) {
    const hitsStumps = Math.abs(stumpPos.x) <= 0.165 && stumpPos.z <= 0.72;
    if (hitsStumps && !freeHit) {
      return tag({
        runs: 0,
        extras: delivery.isNoBall ? 1 : 0,
        extraType: delivery.isNoBall ? "NO_BALL" : void 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: !delivery.isNoBall,
        dismissal: delivery.isNoBall ? "NONE" : "BOWLED",
        timing: "MISS",
        shotType: "DEFEND",
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: delivery.isNoBall ? "No ball! Saved by the overstep \u2014 Free Hit next!" : "Clean bowled! You left a straight ball on the stumps.",
        drsAvailable: false
      });
    }
    const closeLbw = creasePos.x >= -0.22 && creasePos.x <= 0.42 && Math.abs(stumpPos.x) <= 0.22 && delivery.line >= -0.4 && stumpPos.z <= 0.76 && !freeHit && !delivery.isNoBall;
    if (closeLbw && rng() < 0.35) {
      const actuallyOut = Math.abs(stumpPos.x) <= 0.165 && delivery.line >= -0.4 && stumpPos.z <= 0.72;
      const onFieldOut = actuallyOut ? rng() < 0.78 : rng() < 0.2;
      const drsData = generateDRSReview(
        "LBW",
        delivery,
        false,
        onFieldOut ? "OUT" : "NOT_OUT",
        batter.name,
        bowler.name,
        rng,
        false
      );
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: onFieldOut,
        dismissal: onFieldOut ? "LBW" : "NONE",
        timing: "MISS",
        shotType: "DEFEND",
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: onFieldOut ? "No shot offered \u2014 trapped LBW! Review available." : "Close LBW shout turned down \u2014 review available!",
        drsAvailable: true,
        drsData
      });
    }
    if (!delivery.isNoBall && !hitsStumps && delivery.speedKmh >= 136 && Math.abs(creasePos.x) > 0.38 && rng() < 0.14) {
      const byeRuns = rng() < 0.2 ? 4 : 1;
      return tag({
        runs: 0,
        extras: byeRuns,
        extraType: "BYE",
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: "NONE",
        timing: "MISS",
        shotType: "DEFEND",
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: byeRuns === 4 ? stadium.boundaryMeters : 18,
        commentary: byeRuns === 4 ? "FOUR BYES! Keeper had no chance!" : "Beats the keeper \u2014 they scamper a bye.",
        drsAvailable: false
      });
    }
    return tag({
      runs: 0,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing: "MISS",
      shotType: "DEFEND",
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: delivery.isNoBall ? "No ball called \u2014 Free Hit next!" : freeHit ? "Free Hit dot ball \u2014 batter stays safe." : "Good leave \u2014 missing the stumps.",
      drsAvailable: false
    });
  }
  const diffPerfect = difficulty === "EASY" ? 0.125 : difficulty === "MEDIUM" ? 0.095 : 0.072;
  const diffGood = difficulty === "EASY" ? 0.23 : difficulty === "MEDIUM" ? 0.185 : 0.145;
  const diffMistime = difficulty === "EASY" ? 0.36 : difficulty === "MEDIUM" ? 0.3 : 0.245;
  const skillBonus = (batSkill - 0.7) * 0.06;
  const movePenalty = (Math.abs(delivery.swingFactor) + Math.abs(delivery.spinFactor)) * 0.012;
  const absDelta = Math.abs(timingDeltaSec);
  const isLegBall = creasePos.x < -0.18;
  const isOffBall = creasePos.x > 0.18;
  const isWideMismatch = shotType === "LEFT" && creasePos.x > 0.42 || shotType === "RIGHT" && creasePos.x < -0.42;
  const lineMatched = shotType === "DEFEND" || shotType === "STRAIGHT" && Math.abs(creasePos.x) <= 0.34 || shotType === "LOFT" && Math.abs(creasePos.x) <= 0.42 || shotType === "LEFT" && isLegBall || shotType === "RIGHT" && isOffBall;
  const lineBonus = lineMatched ? 0.022 : isWideMismatch ? -0.028 : 0;
  const perfectWindow = Math.max(0.055, diffPerfect + skillBonus + lineBonus - movePenalty);
  const goodWindow = Math.max(0.11, diffGood + skillBonus + lineBonus - movePenalty * 0.5);
  const mistimeWindow = Math.max(0.19, diffMistime + (lineMatched ? 0.02 : -0.015));
  let timing;
  if (absDelta <= perfectWindow) {
    timing = "PERFECT";
  } else if (absDelta <= goodWindow) {
    timing = "GOOD";
  } else if (absDelta <= mistimeWindow) {
    const edgeChance = isWideMismatch ? 0.48 : difficulty === "HARD" ? 0.24 : difficulty === "MEDIUM" ? 0.16 : 0.08;
    if (shotType !== "DEFEND" && rng() < edgeChance) {
      timing = "EDGE";
    } else {
      timing = timingDeltaSec < 0 ? "EARLY" : "LATE";
    }
  } else {
    timing = "MISS";
  }
  if (isWideMismatch && timing === "GOOD" && rng() < 0.24) {
    timing = "EDGE";
  }
  if (timing === "MISS") {
    const whyMissed = timingDeltaSec < 0 ? "Way too early!" : "Way too late!";
    const hitsStumps = Math.abs(stumpPos.x) <= 0.165 && stumpPos.z <= 0.74 && !freeHit && !delivery.isNoBall;
    if (hitsStumps) {
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: "BOWLED",
        timing: "MISS",
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: `BOWLED! ${whyMissed} Ball crashed into the stumps.`,
        drsAvailable: false
      });
    }
    const lbwChance = Math.abs(creasePos.x) <= 0.22 && Math.abs(stumpPos.x) <= 0.22 && delivery.line >= -0.4 && stumpPos.z <= 0.76 && !freeHit && !delivery.isNoBall;
    if (lbwChance && rng() < 0.42) {
      const actuallyOut = Math.abs(stumpPos.x) <= 0.165 && delivery.line >= -0.4 && stumpPos.z <= 0.72;
      const onFieldOut = actuallyOut ? rng() < 0.78 : rng() < 0.22;
      const drsData = generateDRSReview("LBW", delivery, false, onFieldOut ? "OUT" : "NOT_OUT", batter.name, bowler.name, rng, true);
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: onFieldOut,
        dismissal: onFieldOut ? "LBW" : "NONE",
        timing: "MISS",
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: 0,
        landingDistMeters: 0,
        commentary: onFieldOut ? `LBW! ${whyMissed} Trapped in front.` : "Appeals for LBW \u2014 Not Out!",
        drsAvailable: true,
        drsData
      });
    }
    if (!delivery.isNoBall && Math.abs(creasePos.x) <= 0.24 && rng() < 0.18) {
      return tag({
        runs: 0,
        extras: 1,
        extraType: "LEG_BYE",
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: false,
        dismissal: "NONE",
        timing: "MISS",
        shotType,
        exitSpeed: 0,
        launchAngleDeg: 0,
        azimuthDeg: -35,
        landingDistMeters: 18,
        commentary: "Off the pads \u2014 they sneak a leg bye!",
        drsAvailable: false
      });
    }
    return tag({
      runs: 0,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing: "MISS",
      shotType,
      exitSpeed: 0,
      launchAngleDeg: 0,
      azimuthDeg: 0,
      landingDistMeters: 0,
      commentary: delivery.isNoBall ? "No ball! Swing and a miss on a freebie!" : `${whyMissed} Missed outside the stumps.`,
      drsAvailable: false
    });
  }
  if (timing === "EDGE") {
    const edgeTypes = ["OUTSIDE", "INSIDE", "TOP", "GLOVE"];
    const edgeType = edgeTypes[Math.floor(rng() * edgeTypes.length)];
    if ((edgeType === "OUTSIDE" || edgeType === "GLOVE") && !freeHit && !delivery.isNoBall) {
      const catchChance = 0.56 - env.catchPenalty;
      if (rng() < catchChance) {
        const drsData = generateDRSReview("CAUGHT_BEHIND", delivery, true, "OUT", batter.name, bowler.name, rng);
        return tag({
          runs: 0,
          extras: 0,
          isBoundaryFour: false,
          isBoundarySix: false,
          isWicket: true,
          dismissal: "CAUGHT",
          timing: "EDGE",
          edgeType,
          shotType,
          exitSpeed: 18,
          launchAngleDeg: 18,
          azimuthDeg: edgeType === "OUTSIDE" ? 145 : -145,
          landingDistMeters: 16,
          caughtBy: edgeType === "GLOVE" ? "Wicketkeeper" : "First Slip",
          commentary: edgeType === "GLOVE" ? "Faint glove nick! Taken behind the stumps!" : "Thick outside edge! Snatched at slip!",
          drsAvailable: true,
          drsData
        });
      }
      if (rng() < 0.35) {
        return tag({
          runs: 4,
          extras: 0,
          isBoundaryFour: true,
          isBoundarySix: false,
          isWicket: false,
          dismissal: "NONE",
          timing: "EDGE",
          edgeType,
          shotType,
          exitSpeed: 29,
          launchAngleDeg: 8,
          azimuthDeg: 138,
          landingDistMeters: stadium.boundaryMeters + 2,
          droppedCatch: true,
          commentary: "Edged and races past third slip for FOUR!",
          drsAvailable: false
        });
      }
    }
    if (edgeType === "TOP" && !freeHit && !delivery.isNoBall && rng() < 0.45 - env.catchPenalty) {
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: "CAUGHT",
        timing: "EDGE",
        edgeType,
        shotType,
        exitSpeed: 15,
        launchAngleDeg: 64,
        azimuthDeg: (rng() - 0.5) * 40,
        landingDistMeters: 22,
        caughtBy: "Mid-On",
        commentary: "Top edge balloons high \u2014 simple catch inside the ring!",
        drsAvailable: false
      });
    }
    const edgeRuns = rng() < 0.5 ? 1 : 0;
    return tag({
      runs: edgeRuns,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing: "EDGE",
      edgeType,
      shotType,
      exitSpeed: 16,
      launchAngleDeg: 12,
      azimuthDeg: edgeType === "INSIDE" ? -110 : 120,
      landingDistMeters: 24,
      commentary: edgeRuns === 1 ? "Inside edge squirts away for a single." : "Edged! Falls safely short of slip.",
      drsAvailable: false
    });
  }
  const powerBase = shotType === "DEFEND" ? 0.34 : shotType === "LOFT" ? 1.18 : 0.94;
  const timingPower = timing === "PERFECT" ? 1.14 : timing === "GOOD" ? 0.92 : 0.62;
  const speedTransfer = 0.85 + delivery.speedKmh / 145 * 0.25;
  const exitSpeed = (20 + batSkill * 16) * powerBase * timingPower * speedTransfer * (0.95 + rng() * 0.14);
  let launchAngleDeg = shotType === "DEFEND" ? 4 + rng() * 6 : shotType === "LOFT" ? 29 + rng() * 14 : timing === "PERFECT" ? 14 + rng() * 16 : 10 + rng() * 24;
  if (timing === "EARLY" && shotType !== "DEFEND") launchAngleDeg += 18;
  const baseAzimuth = shotType === "LEFT" ? -48 + (rng() - 0.5) * 26 : shotType === "RIGHT" ? 48 + (rng() - 0.5) * 26 : (rng() - 0.5) * 26;
  const azimuthDeg = baseAzimuth + (launchAngleDeg > 20 ? env.windDriftDeg : 0);
  const rad = launchAngleDeg * Math.PI / 180;
  const g = 9.81;
  const airRange = exitSpeed * exitSpeed * Math.sin(2 * rad) / g;
  const dragAdj = shotType === "LOFT" ? 0.82 : 0.88;
  const carryDist = airRange * dragAdj;
  const rollDist = (launchAngleDeg < 18 ? 22 : 12) * env.outfieldSpeed * timingPower * (powerplayActive ? 1.12 : 1);
  const totalDist = Math.round(carryDist + rollDist);
  if (shotType === "DEFEND") {
    const runs2 = timing === "PERFECT" && rng() < 0.3 ? 1 : 0;
    return tag({
      runs: runs2,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: false,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: Math.max(8, totalDist),
      commentary: runs2 === 1 ? "Soft hands \u2014 tucked into the gap for one." : "Solid forward defense.",
      drsAvailable: false
    });
  }
  if (carryDist >= stadium.boundaryMeters && launchAngleDeg >= 20) {
    return tag({
      runs: 6,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: false,
      isBoundarySix: true,
      isWicket: false,
      dismissal: "NONE",
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: Math.round(carryDist),
      commentary: carryDist > stadium.boundaryMeters + 16 ? `MONSTER SIX! ${Math.round(carryDist)}m into the top tier!` : `MASSIVE SIX! Dispatched cleanly over the rope (${Math.round(carryDist)}m)!`,
      drsAvailable: false
    });
  }
  const catchable = launchAngleDeg >= 23 && carryDist >= 20 && carryDist < stadium.boundaryMeters + 1;
  if (catchable && timing !== "PERFECT" && !freeHit && !delivery.isNoBall) {
    const baseCatch = (timing === "EARLY" || timing === "LATE" ? 0.62 : 0.34) - env.catchPenalty;
    const catchProb = powerplayActive ? baseCatch * 0.42 : baseCatch;
    if (rng() < catchProb) {
      const fielderPos = azimuthDeg < -25 ? "Deep Mid-Wicket" : azimuthDeg > 25 ? "Long-Off" : "Straight Boundary";
      return tag({
        runs: 0,
        extras: 0,
        isBoundaryFour: false,
        isBoundarySix: false,
        isWicket: true,
        dismissal: "CAUGHT",
        timing,
        shotType,
        exitSpeed: Math.round(exitSpeed),
        launchAngleDeg: Math.round(launchAngleDeg),
        azimuthDeg: Math.round(azimuthDeg),
        landingDistMeters: Math.round(carryDist),
        caughtBy: fielderPos,
        commentary: `High in the air \u2014 CAUGHT by ${fielderPos}!`,
        drsAvailable: false
      });
    }
  }
  if (totalDist >= stadium.boundaryMeters) {
    return tag({
      runs: 4,
      extras: delivery.isNoBall ? 1 : 0,
      extraType: delivery.isNoBall ? "NO_BALL" : void 0,
      isBoundaryFour: true,
      isBoundarySix: false,
      isWicket: false,
      dismissal: "NONE",
      timing,
      shotType,
      exitSpeed: Math.round(exitSpeed),
      launchAngleDeg: Math.round(launchAngleDeg),
      azimuthDeg: Math.round(azimuthDeg),
      landingDistMeters: stadium.boundaryMeters + 2,
      commentary: timing === "PERFECT" ? "Cracked through the gap \u2014 races away for FOUR!" : "Beats the chasing fielder to the rope for FOUR!",
      drsAvailable: false
    });
  }
  let runs = 0;
  if (totalDist >= 54) runs = 3;
  else if (totalDist >= 38) runs = 2;
  else if (totalDist >= 20) runs = 1;
  return tag({
    runs,
    extras: delivery.isNoBall ? 1 : 0,
    extraType: delivery.isNoBall ? "NO_BALL" : void 0,
    isBoundaryFour: false,
    isBoundarySix: false,
    isWicket: false,
    dismissal: "NONE",
    timing,
    shotType,
    exitSpeed: Math.round(exitSpeed),
    launchAngleDeg: Math.round(launchAngleDeg),
    azimuthDeg: Math.round(azimuthDeg),
    landingDistMeters: Math.max(12, totalDist),
    commentary: runs === 3 ? "Great placement! Running hard \u2014 they take THREE." : runs === 2 ? "Pushed into the deep for a comfortable TWO." : runs === 1 ? "Crisp single rotates the strike." : "Fielded cleanly inside the circle \u2014 dot ball.",
    drsAvailable: false
  });
}

// src/game/matchState.ts
function getPowerplayInfo(innings) {
  const format = innings.format ?? "T20";
  if (format === "TEST") {
    return {
      active: false,
      phase: "TEST",
      maxFieldersOutside: 9,
      label: "Test Field",
      shortLabel: "TEST"
    };
  }
  const totalOvers = Math.max(1, Math.floor(innings.maxBalls / 6));
  const completedOvers = Math.floor(innings.balls / 6);
  const ppOvers = innings.powerplayOvers ?? Math.max(1, Math.round(totalOvers * (format === "ODI" ? 0.2 : 0.3)));
  if (completedOvers < ppOvers) {
    return {
      active: true,
      phase: "POWERPLAY",
      maxFieldersOutside: 2,
      label: `Powerplay (2 out)`,
      shortLabel: "PP"
    };
  }
  const deathStart = format === "ODI" ? Math.max(ppOvers, Math.floor(totalOvers * 0.8)) : Math.max(ppOvers, Math.floor(totalOvers * 0.75));
  if (completedOvers >= deathStart) {
    return {
      active: false,
      phase: "DEATH",
      maxFieldersOutside: 5,
      label: "Death Overs (5 out)",
      shortLabel: "DEATH"
    };
  }
  const middleOut = format === "ODI" ? 4 : 5;
  return {
    active: false,
    phase: "MIDDLE",
    maxFieldersOutside: middleOut,
    label: `Middle Overs (${middleOut} out)`,
    shortLabel: "MID"
  };
}
function getMaxBowlerBalls(innings) {
  const format = innings.format ?? "T20";
  if (format === "TEST") return Infinity;
  const totalOvers = Math.max(1, Math.floor(innings.maxBalls / 6));
  return Math.max(1, Math.ceil(totalOvers / 5)) * 6;
}
function createInnings(battingTeam, bowlingTeam, maxBalls, target = null, format = "T20") {
  const bowlerIndex = findNextBowlerIndex(bowlingTeam, -1);
  const batterStats = {};
  const bowlerStats = {};
  battingTeam.players.forEach((p) => {
    batterStats[p.id] = {
      playerId: p.id,
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: "not out"
    };
  });
  bowlingTeam.players.forEach((p) => {
    bowlerStats[p.id] = {
      playerId: p.id,
      name: p.name,
      balls: 0,
      runsConceded: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
      maidens: 0
    };
  });
  const totalOvers = Math.max(1, Math.floor(maxBalls / 6));
  const powerplayOvers = format === "TEST" ? 0 : Math.max(1, Math.round(totalOvers * (format === "ODI" ? 0.2 : 0.3)));
  const drsLimit = format === "TEST" ? 3 : 2;
  return {
    battingTeamId: battingTeam.id,
    bowlingTeamId: bowlingTeam.id,
    format,
    powerplayOvers,
    bouncersThisOver: 0,
    currentOverRuns: 0,
    drsLimit,
    runs: 0,
    wickets: 0,
    balls: 0,
    maxBalls,
    extras: 0,
    target,
    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: Math.min(2, battingTeam.players.length - 1),
    currentBowlerIndex: bowlerIndex,
    recentBalls: [],
    batterStats,
    bowlerStats,
    drsReviewsRemaining: drsLimit,
    freeHit: false,
    isComplete: false
  };
}
function findNextBowlerIndex(bowlingTeam, prevIndex, bowlerStats, maxBallsPerBowler = Infinity) {
  const isAvailable = (idx) => {
    if (idx === prevIndex) return false;
    if (!Number.isFinite(maxBallsPerBowler) || !bowlerStats) return true;
    const p = bowlingTeam.players[idx];
    return (bowlerStats[p.id]?.balls ?? 0) < maxBallsPerBowler;
  };
  const preferred = [];
  bowlingTeam.players.forEach((p, idx) => {
    if (p.role === "BOWL" || p.role === "ALL") preferred.push(idx);
  });
  const nextPreferred = preferred.find((idx) => idx > prevIndex && isAvailable(idx)) ?? preferred.find((idx) => isAvailable(idx));
  if (nextPreferred !== void 0) return nextPreferred;
  const anyEligible = bowlingTeam.players.findIndex((_, idx) => isAvailable(idx));
  if (anyEligible !== -1) return anyEligible;
  const nextDiff = preferred.find((idx) => idx !== prevIndex);
  if (nextDiff !== void 0) return nextDiff;
  return bowlingTeam.players.length > 1 ? (prevIndex + 1) % bowlingTeam.players.length : 0;
}
function applyBallOutcome(innings, outcome, battingTeam, bowlingTeam, wicketsLimit) {
  const next = {
    ...innings,
    batterStats: { ...innings.batterStats },
    bowlerStats: { ...innings.bowlerStats },
    recentBalls: [...innings.recentBalls]
  };
  const striker = battingTeam.players[next.strikerIndex];
  const bowler = bowlingTeam.players[next.currentBowlerIndex];
  const bStat = { ...next.batterStats[striker.id] };
  const boStat = { ...next.bowlerStats[bowler.id] };
  const isWide = outcome.extraType === "WIDE";
  const isNoBall = outcome.extraType === "NO_BALL";
  const isBye = outcome.extraType === "BYE";
  const isLegBye = outcome.extraType === "LEG_BYE";
  const isByeLike = isBye || isLegBye;
  const isLegal = !isWide && !isNoBall;
  next.runs += outcome.runs + outcome.extras;
  next.extras += outcome.extras;
  if (!isWide) {
    bStat.balls += 1;
    if (!isByeLike) {
      bStat.runs += outcome.runs;
      if (outcome.isBoundaryFour) bStat.fours += 1;
      if (outcome.isBoundarySix) bStat.sixes += 1;
    }
  }
  const bowlerChargedRuns = isByeLike ? 0 : outcome.runs + outcome.extras;
  boStat.runsConceded += bowlerChargedRuns;
  next.currentOverRuns = (innings.currentOverRuns ?? 0) + bowlerChargedRuns;
  if (isWide) boStat.wides += 1;
  if (isNoBall) boStat.noBalls += 1;
  if (outcome.isBouncer) {
    next.bouncersThisOver = (innings.bouncersThisOver ?? 0) + 1;
  }
  if (isLegal) {
    boStat.balls += 1;
    next.balls += 1;
  }
  let token = String(outcome.runs);
  if (isWide) token = outcome.extras > 1 ? `Wd+${outcome.extras - 1}` : "Wd";
  else if (isNoBall) token = outcome.runs > 0 ? `${outcome.runs}Nb` : "Nb";
  else if (isBye) token = `${outcome.extras}b`;
  else if (isLegBye) token = `${outcome.extras}lb`;
  else if (outcome.isWicket) token = "W";
  next.recentBalls.push(token);
  if (next.recentBalls.length > 12) next.recentBalls.shift();
  next.freeHit = isNoBall || innings.freeHit && isWide;
  const canBeDismissed = outcome.isWicket && (outcome.dismissal === "RUN_OUT" || !isNoBall && !isWide && !isByeLike && !innings.freeHit);
  if (canBeDismissed) {
    next.wickets += 1;
    if (outcome.dismissal !== "RUN_OUT") {
      boStat.wickets += 1;
    }
    bStat.isOut = true;
    bStat.dismissalText = outcome.dismissal === "BOWLED" ? `b ${bowler.shortName}` : outcome.dismissal === "LBW" ? `lbw b ${bowler.shortName}` : outcome.dismissal === "CAUGHT" ? `c ${outcome.caughtBy ?? "sub"} b ${bowler.shortName}` : outcome.dismissal === "RUN_OUT" ? "run out" : `out b ${bowler.shortName}`;
    if (next.wickets < wicketsLimit && next.nextBatterIndex < battingTeam.players.length) {
      next.strikerIndex = next.nextBatterIndex;
      next.nextBatterIndex += 1;
    }
  } else {
    const runsCrossed = isByeLike ? outcome.extras : outcome.runs;
    if (runsCrossed % 2 === 1) {
      const tmp = next.strikerIndex;
      next.strikerIndex = next.nonStrikerIndex;
      next.nonStrikerIndex = tmp;
    }
  }
  if (isLegal && next.balls % 6 === 0) {
    if ((next.currentOverRuns ?? 0) === 0) {
      boStat.maidens = (boStat.maidens ?? 0) + 1;
    }
    next.currentOverRuns = 0;
    next.bouncersThisOver = 0;
  }
  next.batterStats[striker.id] = bStat;
  next.bowlerStats[bowler.id] = boStat;
  if (isLegal && next.balls % 6 === 0 && next.balls < next.maxBalls && next.wickets < wicketsLimit) {
    const tmp = next.strikerIndex;
    next.strikerIndex = next.nonStrikerIndex;
    next.nonStrikerIndex = tmp;
    const maxBallsPerBowler = getMaxBowlerBalls(next);
    next.currentBowlerIndex = findNextBowlerIndex(
      bowlingTeam,
      next.currentBowlerIndex,
      next.bowlerStats,
      maxBallsPerBowler
    );
  }
  const chased = next.target !== null && next.runs >= next.target;
  const allOut = next.wickets >= wicketsLimit;
  const oversDone = next.balls >= next.maxBalls;
  if (chased || allOut || oversDone) {
    next.isComplete = true;
  }
  return next;
}

// server.ts
var PORT = Number(process.env.PORT ?? 3e3);
var rooms = /* @__PURE__ */ new Map();
var MAX_ROOMS = 200;
var ALLOWED_FORMATS = /* @__PURE__ */ new Set(["T20", "ODI", "TEST", "IPL", "BBL"]);
var ALLOWED_WEATHERS = /* @__PURE__ */ new Set(["SUNNY", "OVERCAST", "DUSK_DEW", "DRIZZLE", "WINDY"]);
var ALLOWED_PITCHES = /* @__PURE__ */ new Set(["BALANCED", "GREEN", "DUSTY", "HARD", "CRACKED"]);
var ALLOWED_DELIVERIES = /* @__PURE__ */ new Set([
  "STOCK",
  "YORKER",
  "BOUNCER",
  "INSWINGER",
  "OUTSWINGER",
  "OFF_CUTTER",
  "LEG_SPIN",
  "OFF_SPIN",
  "GOOGLY",
  "SLOWER"
]);
var ALLOWED_SHOTS = /* @__PURE__ */ new Set(["LEFT", "STRAIGHT", "RIGHT", "LOFT", "DEFEND"]);
function clampFinite(value, fallback, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}
function sanitizeId(value, fallback) {
  const clean = String(value ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  return clean || fallback;
}
function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? makeCode() : code;
}
function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
function serializeRoom(room) {
  return {
    code: room.code,
    format: room.format,
    overs: room.overs,
    stadiumId: room.stadiumId,
    weather: room.weather,
    pitch: room.pitch,
    phase: room.phase,
    inningsNum: room.inningsNum,
    batterIsHost: room.batterIsHost,
    host: {
      name: room.players[0].name,
      teamId: room.players[0].teamId,
      connected: room.players[0].connected
    },
    guest: room.players[1] ? {
      name: room.players[1].name,
      teamId: room.players[1].teamId,
      connected: room.players[1].connected
    } : null,
    innings: room.innings,
    firstInnings: room.firstInnings,
    activeDelivery: room.activeDelivery,
    lastOutcome: room.lastOutcome
  };
}
function broadcastRoom(room, extraEvent) {
  const snapshot = serializeRoom(room);
  const msg = { type: "room:state", room: snapshot, ...extraEvent };
  sendJson(room.players[0].ws, msg);
  if (room.players[1]) sendJson(room.players[1].ws, msg);
}
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    next();
  });
  app.use(express.json({ limit: "64kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });
  app.get("/api/rooms", (_req, res) => {
    const open = Array.from(rooms.values()).filter((r) => r.phase === "WAITING").slice(0, 12).map((r) => ({
      code: r.code,
      hostName: r.players[0].name,
      teamId: r.players[0].teamId,
      format: r.format,
      overs: r.overs,
      stadiumId: r.stadiumId
    }));
    res.json({ rooms: open });
  });
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 8192 });
  wss.on("connection", (ws) => {
    let currentRoomCode = null;
    let playerRole = null;
    ws.on("message", (raw) => {
      let data;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
        data = parsed;
      } catch {
        return;
      }
      const type = String(data.type ?? "");
      if (type === "room:create") {
        if (currentRoomCode) {
          const prev = rooms.get(currentRoomCode);
          if (prev && playerRole === "host" && (!prev.players[1] || !prev.players[1].connected)) {
            rooms.delete(currentRoomCode);
          }
        }
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: "room:error", message: "Server rooms are full. Try again shortly." });
          return;
        }
        const code = makeCode();
        const hostName = String(data.name ?? "Host").trim().slice(0, 30) || "Host";
        const teamId = sanitizeId(data.teamId, "ind");
        const rawFormat = String(data.format ?? "T20");
        const format = ALLOWED_FORMATS.has(rawFormat) ? rawFormat : "T20";
        const overs = Math.round(clampFinite(data.overs, 2, 1, 20));
        const stadiumId = sanitizeId(data.stadiumId, "wankhede");
        const rawWeather = String(data.weather ?? "SUNNY");
        const weather = ALLOWED_WEATHERS.has(rawWeather) ? rawWeather : "SUNNY";
        const rawPitch = String(data.pitch ?? "BALANCED");
        const pitch = ALLOWED_PITCHES.has(rawPitch) ? rawPitch : "BALANCED";
        const room2 = {
          code,
          format,
          overs,
          stadiumId,
          weather,
          pitch,
          players: [{ id: `p_${Date.now()}_h`, name: hostName, teamId, ws, connected: true }, null],
          phase: "WAITING",
          inningsNum: 1,
          innings: null,
          firstInnings: null,
          activeDelivery: null,
          batterIsHost: true,
          lastOutcome: null,
          updatedAt: Date.now()
        };
        rooms.set(code, room2);
        currentRoomCode = code;
        playerRole = "host";
        sendJson(ws, { type: "room:joined", role: "host", room: serializeRoom(room2) });
        return;
      }
      if (type === "room:join") {
        const code = String(data.code ?? "").trim().toUpperCase();
        const room2 = rooms.get(code);
        if (!room2) {
          sendJson(ws, { type: "room:error", message: `Room ${code} not found.` });
          return;
        }
        if (room2.players[1] && room2.players[1].connected) {
          sendJson(ws, { type: "room:error", message: `Room ${code} is already full.` });
          return;
        }
        const guestName = String(data.name ?? "Challenger").trim().slice(0, 30) || "Challenger";
        const teamId = sanitizeId(data.teamId, "aus");
        room2.players[1] = {
          id: `p_${Date.now()}_g`,
          name: guestName,
          teamId,
          ws,
          connected: true
        };
        room2.phase = "BOWL_SELECT";
        room2.inningsNum = 1;
        room2.batterIsHost = true;
        const hostTeam = getTeamById(room2.players[0].teamId);
        const guestTeam = getTeamById(room2.players[1].teamId);
        room2.innings = createInnings(hostTeam, guestTeam, room2.overs * 6, null, room2.format);
        room2.activeDelivery = null;
        room2.lastOutcome = null;
        room2.updatedAt = Date.now();
        currentRoomCode = code;
        playerRole = "guest";
        sendJson(ws, { type: "room:joined", role: "guest", room: serializeRoom(room2) });
        broadcastRoom(room2);
        return;
      }
      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room || !room.players[1] || !room.innings) return;
      if (type === "match:bowl" && room.phase === "BOWL_SELECT") {
        const isBowlerTurn = playerRole === "host" && !room.batterIsHost || playerRole === "guest" && room.batterIsHost;
        if (!isBowlerTurn) return;
        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        const bowler = bowlTeam.players[room.innings.currentBowlerIndex];
        const rawDelivery = String(data.deliveryType ?? "STOCK");
        const forced = {
          type: ALLOWED_DELIVERIES.has(rawDelivery) ? rawDelivery : "STOCK",
          line: clampFinite(data.line, 0, -0.9, 0.9),
          length: clampFinite(data.length, 0.35, 0.05, 0.92)
        };
        room.activeDelivery = generateDelivery(
          bowler,
          room.weather,
          room.pitch,
          "MEDIUM",
          room.format,
          forced
        );
        room.phase = "DELIVERED";
        room.lastOutcome = null;
        room.updatedAt = Date.now();
        broadcastRoom(room);
        return;
      }
      if (type === "match:shot" && room.phase === "DELIVERED" && room.activeDelivery) {
        const isBatterTurn = playerRole === "host" && room.batterIsHost || playerRole === "guest" && !room.batterIsHost;
        if (!isBatterTurn) return;
        const batTeam = getTeamById(room.batterIsHost ? room.players[0].teamId : room.players[1].teamId);
        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        const batter = batTeam.players[room.innings.strikerIndex];
        const bowler = bowlTeam.players[room.innings.currentBowlerIndex];
        const stadium = getStadiumById(room.stadiumId);
        const rawShot = String(data.shotType ?? "STRAIGHT");
        const shotType = ALLOWED_SHOTS.has(rawShot) ? rawShot : "STRAIGHT";
        const rawDelta = data.timingDeltaSec;
        const timingDeltaSec = rawDelta === null || rawDelta === void 0 ? null : clampFinite(rawDelta, 0, -0.35, 0.35);
        const pp = getPowerplayInfo(room.innings);
        const outcome = resolveBallOutcome({
          delivery: room.activeDelivery,
          shotType,
          timingDeltaSec,
          batter,
          bowler,
          stadium,
          weather: room.weather,
          pitch: room.pitch,
          format: room.format,
          freeHit: room.innings.freeHit,
          powerplayActive: pp.active,
          bouncersThisOver: room.innings.bouncersThisOver ?? 0
        });
        room.innings = applyBallOutcome(room.innings, outcome, batTeam, bowlTeam, 10);
        room.lastOutcome = outcome;
        room.activeDelivery = null;
        room.updatedAt = Date.now();
        if (room.innings.isComplete) {
          if (room.inningsNum === 1) {
            room.firstInnings = room.innings;
            room.inningsNum = 2;
            room.batterIsHost = !room.batterIsHost;
            room.phase = "INNINGS_BREAK";
          } else {
            room.phase = "FINISHED";
          }
        } else {
          room.phase = "BOWL_SELECT";
        }
        broadcastRoom(room, { eventOutcome: outcome });
        return;
      }
      if (type === "match:startSecond" && room.phase === "INNINGS_BREAK" && room.firstInnings) {
        const batTeam = getTeamById(room.batterIsHost ? room.players[0].teamId : room.players[1].teamId);
        const bowlTeam = getTeamById(room.batterIsHost ? room.players[1].teamId : room.players[0].teamId);
        room.innings = createInnings(batTeam, bowlTeam, room.overs * 6, room.firstInnings.runs + 1, room.format);
        room.phase = "BOWL_SELECT";
        room.activeDelivery = null;
        room.lastOutcome = null;
        room.updatedAt = Date.now();
        broadcastRoom(room);
      }
    });
    ws.on("close", () => {
      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      if (playerRole === "host") room.players[0].connected = false;
      if (playerRole === "guest" && room.players[1]) room.players[1].connected = false;
      if (!room.players[0].connected && (!room.players[1] || !room.players[1].connected)) {
        rooms.delete(currentRoomCode);
      } else {
        broadcastRoom(room);
      }
    });
  });
  setInterval(() => {
    const cutoff = Date.now() - 30 * 60 * 1e3;
    for (const [code, room] of rooms.entries()) {
      if (room.updatedAt < cutoff) rooms.delete(code);
    }
  }, 60 * 1e3).unref();
  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(process.cwd(), "dist");
  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`318 server listening on http://localhost:${PORT}`);
  });
}
startServer();
