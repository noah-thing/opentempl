-- How many copies were open in each five minutes, and how many of those had someone else in the design.
-- Two numbers and a time: nothing here says who. Kept for two days.
CREATE TABLE live (
	slot INTEGER PRIMARY KEY,
	n INTEGER NOT NULL,
	together INTEGER NOT NULL
);
