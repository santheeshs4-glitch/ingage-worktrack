'use strict';
/* Fixed lists: roles, first people, holidays, departments. */

const ROLES = ['Admin', 'Manager', 'Program Manager', 'Team Lead', 'HR', 'CEO', 'Employee'];
const HR_ROLES = ['Program Manager', 'Team Lead', 'Employee']; /* people HR may add and edit */
const PHOTO_MAX = 400 * 1024; /* largest profile photo kept (the browser shrinks photos to 256 px first) */
const BOSS = r => ['Admin', 'Manager', 'Program Manager', 'Team Lead', 'CEO'].includes(r);
const DEFPW = { Admin: 'admin123', Manager: 'manager123', 'Program Manager': 'program123', 'Team Lead': 'lead123', HR: 'hr123', CEO: 'ceo123', Employee: 'emp123' };
/* Company holiday list 2025 (from the official PDF). Admin/HR can add or remove dates in the Holidays page. r:1 = restricted holiday */
const HOLIDAYS = [
  ['2025-01-01', "New Year's Day", 'Festival', 0], ['2025-01-14', 'Pongal', 'Festival', 0], ['2025-01-15', 'Maatu Pongal / Thiruvalluvar Day', 'Festival', 0],
  ['2025-04-14', 'Tamil New Year', 'Festival', 0], ['2025-05-01', 'May Day', 'National', 0], ['2025-08-15', 'Independence Day', 'National', 0],
  ['2025-10-02', 'Gandhi Jayanti / Vijaya Dashami', 'National', 0], ['2025-10-20', 'Diwali', 'Festival', 0], ['2025-12-25', 'Christmas Day', 'Festival', 0],
  ['2025-03-31', 'Ramzan / Idul Fitr', 'Festival', 1], ['2025-04-18', 'Good Friday', 'Festival', 1], ['2025-06-07', 'Bakrid / Eid al Adha', 'Festival', 1],
  ['2025-08-27', 'Ganesh Chaturthi', 'Festival', 1], ['2025-10-01', 'Ayudha Pooja', 'Festival', 1]
].map((h, i) => ({ id: i + 1, d: h[0], n: h[1], t: h[2], r: h[3] }));
/* Real team (from the live site). Added automatically on first run, or when the database only has the admin. */
const TEAM = [
  ['CEO', 'ceo', 'CEO', 'ceo123', 'Operations', 'Chief Executive Officer', ''],
  ['Sri Harsha', 'sriharsha', 'Manager', 'manager123', 'Operations', 'Vice President', 'ceo', 'VP'],
  ['Babu', 'babu', 'Manager', 'manager123', 'Operations', 'General Manager', 'sriharsha', 'General Manager'],
  ['Jeyaram', 'jeyaram', 'Program Manager', 'lead123', 'Development', 'Program Manager', 'babu'],
  ['Abishek V', 'abishek', 'Team Lead', 'lead123', 'Development', 'Team Lead', 'jeyaram'],
  ['HR', 'hr', 'HR', 'hr123', 'HR', 'HR Executive', 'ceo'],
  ...['Abinesh', 'Madhan', 'Silambarasan', 'Deepika', 'Dhivya', 'Divya', 'Gunaseelan', 'Pooja', 'Rajashree', 'Santheesh', 'Pavithra']
    .map(n => [n, n.toLowerCase(), 'Employee', 'emp123', 'Development', 'Team Member', 'abishek'])
];
/* Added later – applied to an existing database on start-up, only when the username is not already there. */
const TEAM2 = [
  ['Bhargavi', 'bhargavi', 'Team Lead', 'lead123', 'Development', 'Team Lead', 'jeyaram'],
  ['Pradeepa', 'pradeepa', 'Employee', 'emp123', 'Development', 'Team Member', 'bhargavi'],
  ['Pooja V', 'poojav', 'Employee', 'emp123', 'Development', 'Team Member', 'bhargavi'],
  ['Selvakumar', 'selvakumar', 'Team Lead', 'lead123', 'Development', 'Team Lead', 'jeyaram'],
  ['Visnupriya', 'visnupriya', 'Employee', 'emp123', 'Development', 'Team Member', 'selvakumar']
];
const KNOWN_PW = [...Object.values(DEFPW), 'admin123', 'lead123'];
const DEPTS = ['Operations', 'Development', 'Training', 'Design', 'Marketing', 'Sales', 'HR', 'QA'];
/* Holiday List 2027 (company PDF) + Christmas Day 2027; r:1 = restricted holiday (employees may take two of these) */
const HOL2027 = [['2027-01-01', "New Year's Day", 'Festival', 0], ['2027-01-15', 'Pongal', 'Festival', 0], ['2027-01-16', 'Thiruvalluvar Day', 'Festival', 0], ['2027-01-26', 'Republic Day', 'National', 0],
  ['2027-03-26', 'Good Friday', 'Festival', 0], ['2027-04-14', "Tamil New Year's Day", 'Festival', 0], ['2027-05-01', 'May Day', 'National', 0], ['2027-05-17', 'Bakrid', 'Festival', 0],
  ['2027-10-02', 'Gandhi Jayanthi', 'National', 0], ['2027-10-28', 'Deepavali', 'Festival', 0], ['2027-12-25', 'Christmas Day', 'Festival', 0],
  ['2027-03-10', 'Ramzan', 'Festival', 1], ['2027-06-15', 'Muharram', 'Festival', 1], ['2027-09-04', 'Vinayakar Chathurthi', 'Festival', 1], ['2027-10-08', 'Ayutha Pooja', 'Festival', 1], ['2027-10-29', 'Deepavali', 'Festival', 1]];

module.exports = { ROLES, HR_ROLES, PHOTO_MAX, BOSS, DEFPW, HOLIDAYS, TEAM, TEAM2, KNOWN_PW, DEPTS, HOL2027 };
