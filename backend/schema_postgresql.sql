-- MediShield PostgreSQL Schema

CREATE TABLE audit (
	id SERIAL NOT NULL, 
	actor INTEGER, 
	action VARCHAR(80) NOT NULL, 
	subject VARCHAR(120) NOT NULL, 
	outcome VARCHAR(30) NOT NULL, 
	created INTEGER NOT NULL, 
	prev_hash VARCHAR(64) NOT NULL, 
	hash VARCHAR(64) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE inquiries (
	id SERIAL NOT NULL, 
	email VARCHAR(254) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	message TEXT NOT NULL, 
	created INTEGER NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE institutions (
	id SERIAL NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	location VARCHAR(200) NOT NULL, 
	kind VARCHAR(30) NOT NULL, 
	verified INTEGER NOT NULL, 
	details TEXT NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE rates (
	key VARCHAR(64) NOT NULL, 
	count INTEGER NOT NULL, 
	"window" INTEGER NOT NULL, 
	PRIMARY KEY (key)
);

CREATE TABLE facility_ids (
	reference VARCHAR(80) NOT NULL, 
	institution INTEGER NOT NULL, 
	PRIMARY KEY (reference), 
	UNIQUE (institution), 
	FOREIGN KEY(institution) REFERENCES institutions (id)
);

CREATE TABLE users (
	id SERIAL NOT NULL, 
	email VARCHAR(254) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	password TEXT NOT NULL, 
	role VARCHAR(30) NOT NULL, 
	verified INTEGER NOT NULL, 
	approved INTEGER NOT NULL, 
	active INTEGER NOT NULL, 
	institution INTEGER, 
	details TEXT NOT NULL, 
	public_id VARCHAR(40) NOT NULL, 
	mfa TEXT NOT NULL, 
	failed_logins INTEGER NOT NULL, 
	locked_until INTEGER NOT NULL, 
	status_note VARCHAR(300) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (email), 
	FOREIGN KEY(institution) REFERENCES institutions (id), 
	UNIQUE (public_id)
);

CREATE TABLE challenges (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	kind VARCHAR(20) NOT NULL, 
	digest VARCHAR(64) NOT NULL, 
	expires INTEGER NOT NULL, 
	attempts INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE items (
	id SERIAL NOT NULL, 
	kind VARCHAR(40) NOT NULL, 
	owner INTEGER NOT NULL, 
	target INTEGER, 
	institution INTEGER, 
	status VARCHAR(40) NOT NULL, 
	data TEXT NOT NULL, 
	created INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(owner) REFERENCES users (id), 
	FOREIGN KEY(target) REFERENCES users (id), 
	FOREIGN KEY(institution) REFERENCES institutions (id)
);

CREATE TABLE mobile_logins (
	number VARCHAR(16) NOT NULL, 
	user_id INTEGER NOT NULL, 
	PRIMARY KEY (number), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE sessions (
	id VARCHAR(64) NOT NULL, 
	user_id INTEGER NOT NULL, 
	csrf VARCHAR(80) NOT NULL, 
	expires INTEGER NOT NULL, 
	created INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE slots (
	id SERIAL NOT NULL, 
	doctor INTEGER NOT NULL, 
	starts INTEGER NOT NULL, 
	ends INTEGER NOT NULL, 
	kind VARCHAR(40) NOT NULL, 
	fee INTEGER NOT NULL, 
	open INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (doctor, starts), 
	FOREIGN KEY(doctor) REFERENCES users (id)
);

CREATE TABLE appointments (
	id SERIAL NOT NULL, 
	slot INTEGER NOT NULL, 
	patient INTEGER NOT NULL, 
	doctor INTEGER NOT NULL, 
	status VARCHAR(30) NOT NULL, 
	reason TEXT NOT NULL, 
	created INTEGER NOT NULL, 
	booking_key VARCHAR(100) NOT NULL, 
	reserved_slot INTEGER, 
	note VARCHAR(300) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(slot) REFERENCES slots (id), 
	FOREIGN KEY(patient) REFERENCES users (id), 
	FOREIGN KEY(doctor) REFERENCES users (id), 
	UNIQUE (booking_key), 
	UNIQUE (reserved_slot), 
	FOREIGN KEY(reserved_slot) REFERENCES slots (id)
);

CREATE TABLE records (
	id SERIAL NOT NULL, 
	patient INTEGER NOT NULL, 
	author INTEGER NOT NULL, 
	category VARCHAR(60) NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	mime VARCHAR(100) NOT NULL, 
	sha VARCHAR(64) NOT NULL, 
	blob VARCHAR(80) NOT NULL, 
	created INTEGER NOT NULL, 
	parent INTEGER, 
	appointment INTEGER, 
	review VARCHAR(30) NOT NULL, 
	source TEXT NOT NULL, 
	integrity_ok INTEGER NOT NULL, 
	last_verified_at INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(patient) REFERENCES users (id), 
	FOREIGN KEY(author) REFERENCES users (id), 
	FOREIGN KEY(parent) REFERENCES records (id), 
	FOREIGN KEY(appointment) REFERENCES appointments (id)
);

CREATE TABLE grants (
	id SERIAL NOT NULL, 
	patient INTEGER NOT NULL, 
	requester INTEGER NOT NULL, 
	record INTEGER, 
	kind VARCHAR(30) NOT NULL, 
	purpose TEXT NOT NULL, 
	hours INTEGER NOT NULL, 
	expires INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	created INTEGER NOT NULL, 
	document_ids TEXT NOT NULL, 
	categories TEXT NOT NULL, 
	report_title VARCHAR(200) NOT NULL, 
	initiated_by VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(patient) REFERENCES users (id), 
	FOREIGN KEY(requester) REFERENCES users (id), 
	FOREIGN KEY(record) REFERENCES records (id)
);
