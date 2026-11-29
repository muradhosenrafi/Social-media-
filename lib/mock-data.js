export const currentUser = {
  name: "jone dame",
  username: "jone-dame",
  verified: false,
  balance: "10.00",
  avatar: null,
};

export const friendRequestCount = 3;
export const hasUnreadNotifications = true;

export const people = [
  { id: 1, name: "সাদিয়া", username: "sadia", avatar: null },
  { id: 2, name: "লামিয়া", username: "lamia", avatar: null },
];

export const chatContacts = [
  { id: 1, name: "murad", username: "murad", avatar: null },
  { id: 2, name: "sadia", username: "sadia", avatar: null },
];

export const stories = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `Story ${i + 1}`,
  seen: i > 6,
  avatar: null,
}));

export const profiles = {
  "jone-dame": {
    name: "jone dame",
    username: "jone-dame",
    verified: false,
    avatar: null,
    cover: null,
    location: "Dhaka",
    birthday: "15/05/2000",
    relationship: "single", // single | in_relationship | married
    gender: "male",
  },
  sadia: {
    name: "সাদিয়া",
    username: "sadia",
    verified: false,
    avatar: null,
    cover: null,
    location: "Chattogram",
    birthday: "02/11/2001",
    relationship: "single",
  },
  lamia: {
    name: "লামিয়া",
    username: "lamia",
    verified: false,
    avatar: null,
    cover: null,
    location: "Sylhet",
    birthday: "20/03/1999",
    relationship: "in_relationship",
  },
};

export const getProfile = (username) => profiles[username] ?? null;
