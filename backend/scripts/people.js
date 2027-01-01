// People and payments for a new, empty database. seed.js moves every date forward so the newest ones are from the last day.
// Times are Indian time, amounts are rupees.

// key, name, mobile number, balance, joined
export const people = [
    ['aarav', 'Aarav Nair', '9876541207', 31240, '2026-09-14T10:12'],
    ['kabir', 'Kabir Mehta', '9876542318', 18460, '2026-09-14T19:40'],
    ['priya', 'Priya Sharma', '9876543460', 9420, '2026-09-16T08:25'],
    ['shah', 'Priya Shah', '9876544529', 6150, '2026-09-21T13:02'],
    ['ananya', 'Ananya Rao', '9876545683', 22780, '2026-09-22T17:48'],
    ['rohan', 'Rohan Das', '9876546714', 96300, '2026-09-28T11:30'],
    ['meera', 'Meera Iyer', '9876547856', 7365, '2026-10-02T21:15'],
    ['ishaan', 'Ishaan Kulkarni', '9876548921', 14890, '2026-10-05T09:05'],
    ['sneha', 'Sneha Reddy', '9876540394', 27610, '2026-10-06T18:22'],
    ['farhan', 'Farhan Qureshi', '9876541475', 5480, '2026-10-19T12:44'],
    ['nisha', 'Nisha Verma', '9876542586', 41200, '2026-10-27T20:09'],
    ['devika', 'Devika Menon', '9876543697', 11930, '2026-11-08T15:36'],
];

// from, to, amount, when, how, note
export const payments = [
    ['aarav', 'rohan', 14500, '2026-10-01T09:12', 'bank', 'Rent'],
    ['kabir', 'aarav', 500, '2026-10-04T21:05', 'contact', 'Football'],
    ['aarav', 'priya', 1850, '2026-10-06T19:31', 'contact', 'Groceries'],
    ['sneha', 'aarav', 22000, '2026-10-07T11:20', 'bank', 'Logo and website design'],
    ['aarav', 'kabir', 450, '2026-10-11T20:48', 'contact', 'Football'],
    ['aarav', 'meera', 640, '2026-10-13T18:02', 'qr', 'Books'],
    ['ishaan', 'aarav', 1200, '2026-10-15T22:14', 'contact', 'Dinner'],
    ['aarav', 'priya', 2050, '2026-10-19T19:10', 'contact', 'Groceries'],
    ['aarav', 'ananya', 1120, '2026-10-21T13:33', 'bank', 'Electricity bill'],
    ['farhan', 'kabir', 300, '2026-10-22T08:51', 'qr', 'Coffee'],
    ['aarav', 'kabir', 500, '2026-10-25T21:00', 'contact', 'Football'],
    ['nisha', 'sneha', 18500, '2026-10-29T16:27', 'bank', 'Interior consultation'],
    ['aarav', 'rohan', 14500, '2026-11-01T09:05', 'bank', 'Rent'],
    ['priya', 'meera', 900, '2026-11-02T12:18', 'contact', 'Yoga class'],
    ['aarav', 'priya', 1950, '2026-11-04T19:44', 'contact', 'Groceries'],
    ['sneha', 'aarav', 18000, '2026-11-06T10:36', 'bank', 'Website design, part 2'],
    ['aarav', 'ishaan', 2400, '2026-11-08T14:09', 'contact', 'Gifts'],
    ['kabir', 'ananya', 3500, '2026-11-08T17:55', 'contact', 'House party'],
    ['aarav', 'kabir', 500, '2026-11-12T20:57', 'contact', 'Football'],
    ['meera', 'aarav', 1500, '2026-11-15T18:40', 'qr', 'Concert ticket'],
    ['aarav', 'farhan', 850, '2026-11-17T08:22', 'qr', 'Bike service'],
    ['aarav', 'priya', 2100, '2026-11-19T19:26', 'contact', 'Groceries'],
    ['ishaan', 'rohan', 12000, '2026-11-20T10:02', 'bank', 'Room deposit'],
    ['aarav', 'ananya', 980, '2026-11-22T13:15', 'bank', 'Electricity bill'],
    ['devika', 'nisha', 7600, '2026-11-24T15:48', 'bank', 'Pottery workshop'],
    ['aarav', 'kabir', 450, '2026-11-26T21:11', 'contact', 'Football'],
    ['farhan', 'ishaan', 1000, '2026-11-28T09:37', 'contact', 'Trek booking'],
    ['aarav', 'rohan', 14500, '2026-12-01T09:08', 'bank', 'Rent'],
    ['aarav', 'priya', 1900, '2026-12-03T19:52', 'contact', 'Groceries'],
    ['sneha', 'aarav', 25000, '2026-12-05T11:43', 'bank', 'Brand photos and menu design'],
    ['aarav', 'meera', 700, '2026-12-06T17:29', 'qr', 'Books'],
    ['aarav', 'devika', 1350, '2026-12-08T13:04', 'contact', 'Birthday cake'],
    ['kabir', 'farhan', 2200, '2026-12-10T18:16', 'qr', 'Bike tyres'],
    ['aarav', 'kabir', 500, '2026-12-10T21:03', 'contact', 'Football'],
    ['ishaan', 'aarav', 850, '2026-12-12T23:10', 'contact', 'Cab home'],
    ['nisha', 'devika', 5200, '2026-12-14T16:33', 'bank', 'Table runners'],
    ['aarav', 'priya', 2000, '2026-12-16T19:20', 'contact', 'Groceries'],
    ['aarav', 'ishaan', 15000, '2026-12-17T10:41', 'contact', 'Goa trip'],
    ['ananya', 'meera', 1100, '2026-12-18T12:27', 'contact', 'Yoga class'],
    ['aarav', 'sneha', 3200, '2026-12-19T15:58', 'bank', 'Printing'],
    ['aarav', 'ananya', 1240, '2026-12-20T13:21', 'bank', 'Electricity bill'],
    ['kabir', 'aarav', 6400, '2026-12-21T20:35', 'bank', 'Goa trip share'],
    ['meera', 'devika', 480, '2026-12-22T11:12', 'qr', 'Candles'],
    ['aarav', 'kabir', 450, '2026-12-24T20:49', 'contact', 'Football'],
    ['aarav', 'devika', 1600, '2026-12-25T12:06', 'contact', 'Chocolate cake'],
    ['rohan', 'nisha', 38000, '2026-12-26T14:44', 'bank', 'Laptop'],
    ['aarav', 'farhan', 620, '2026-12-27T09:18', 'qr', 'Bike wash and oil'],
    ['sneha', 'aarav', 12500, '2026-12-28T10:55', 'bank', 'Posters'],
    ['farhan', 'aarav', 4000, '2026-12-28T18:07', 'contact', 'Half of the speaker'],
    ['aarav', 'priya', 2150, '2026-12-29T19:38', 'contact', 'Groceries'],
    ['ishaan', 'sneha', 9000, '2026-12-29T21:26', 'contact', 'Workshop fee'],
    ['aarav', 'meera', 1800, '2026-12-30T13:17', 'contact', 'Concert tickets'],
    ['ananya', 'aarav', 750, '2026-12-31T19:42', 'contact', ''],
    ['devika', 'aarav', 1200, '2026-12-31T20:20', 'contact', 'Snacks for tonight'],
    ['aarav', 'shah', 1800, '2026-12-31T22:36', 'contact', 'Groceries'],
];

// from, to, amount, reason, asked at, then how it went
export const undos = [
    ['priya', 'meera', 900, 'other', '2026-11-05T10:20', { status: 'refused', note: 'The class was moved to another day', reply: ['keep', 'They joined the new batch', '2026-11-05T12:02'], decidedBy: 'team', decidedAt: '2026-11-05T16:45', teamNote: 'The class was taken, so the payment stands.' }],
    ['kabir', 'farhan', 2200, 'wrong_amount', '2026-12-10T19:01', { status: 'refunded', note: 'Typed the old price', reply: ['return', 'Yes, it was ₹1,700 this time', '2026-12-10T19:50'], decidedBy: 'receiver', decidedAt: '2026-12-10T19:50' }],
    ['aarav', 'ishaan', 15000, 'wrong_amount', '2026-12-17T10:58', { status: 'refunded', note: 'Meant to send ₹1,500, added a zero', reply: ['return', 'Noticed it too, sending it back', '2026-12-17T11:21'], decidedBy: 'receiver', decidedAt: '2026-12-17T11:21' }],
    ['meera', 'devika', 480, 'wrong_person', '2026-12-22T11:25', { status: 'withdrawn', decidedAt: '2026-12-22T11:52' }],
    ['rohan', 'nisha', 38000, 'other', '2026-12-30T11:14', { status: 'review', note: 'The laptop screen has a dead line I did not see at first', reply: ['keep', 'It was checked in front of me and worked fine', '2026-12-30T14:37'] }],
    ['ishaan', 'sneha', 9000, 'wrong_person', '2026-12-30T22:10', { status: 'review', note: 'This was for another Sneha, my landlord', reply: ['keep', 'They signed up for my weekend workshop', '2026-12-31T09:12'] }],
    ['ananya', 'aarav', 750, 'other', '2026-12-31T20:05', { status: 'asked', note: 'I already gave you this in cash, sorry!' }],
];

// from, to, amount, note, when, status
export const requests = [
    ['meera', 'aarav', 450, 'Cab from the airport', '2026-12-23T08:15', 'declined'],
    ['aarav', 'kabir', 900, 'Pizza night', '2026-12-27T22:40', 'open'],
    ['aarav', 'ishaan', 1800, 'Goa villa, your share', '2026-12-30T21:14', 'open'],
    ['kabir', 'aarav', 650, 'Turf booking', '2026-12-31T21:31', 'open'],
];

// The day after the newest payment.
export const END = '2027-01-01T00:00';
