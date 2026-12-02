// Haya envelope invitation: every look and timing setting lives here.
// Edit a value, commit, and the demo page updates. Sizes marked % are of the phone-width column.

export const hayaEnvelope = {
	background: "#f3e2c3", // page colour until the silk picture loads
	backgroundImage: "/haya-bg.jpg", // silk background (9:16)
	footerBackground: "#071b0f", // closing section and the strip that rises after the tap
	stageMaxWidth: 430, // widest the invitation column gets (px). Laptops use the same phone column.

	welcome: { font: "Berkshire Swash", color: "#276041", size: "clamp(1.55rem, 7vw, 2.1rem)", gap: 14 },
	hint: { font: "Unna", color: "#5a1016", size: "1.1rem" },

	footer: {
		bg: "/haya-footer-bg-m.jpg",
		nameFont: "Berkshire Swash",
		titleFont: "Berkshire Swash",
		seatFont: "Berkshire Swash",
		createdByColor: "rgba(246, 236, 214, 0.7)",
		brandStartColor: "#fbf6ea",
		brandEndColor: "#d4a276",
		// design pixels of the footer picture (1080 x 1500)
		nameY: 415, nameMax: 880, nameFs: 97,
		titleY: 648, titleFs: 54,
		seatY: 735, seatPitch: 70, seatFs: 46, seatMaxY: 915, seatMax: 900,
		brandY: 1360,
	},

	buttons: { font: "Unna", background: "#b1232c", text: "#ffffff" },
	viewer: { background: "rgba(40, 16, 10, 0.88)", text: "#fff3e0" },

	images: {
		closed: "/haya3-closed.webp",
		body: "/haya3-body.webp",
		front: "/haya3-front.webp",
		flap: "/haya3-flap.webp",
		flapBack: "/haya3-flapback.webp",
	},

	// Pixel sizes of the envelope pictures. Do not change unless the pictures change.
	envelope: {
		w: 789,
		h: 519,
		flap: { x: 5, y: 0, w: 780, h: 388 },
		holeBottom: 228,
		sealX: 49.9,
		sealY: 63.1,
	},

	ripple: { enabled: true, duration: 2600 },
	sparkle: { enabled: true, max: 96, starShare: 0.22, fadeMs: 1800 },
	confetti: { enabled: true, count: 130, spawnMs: 3400 },
	music: { src: "", volume: 0.6 },

	// Where the tray is painted inside the background picture (fractions of the picture)
	trayInBg: { iw: 1440, ih: 2560, cx: 0.5, cy: 0.5164, w: 0.9736, h: 0.373 },

	layout: {
		envelopeWidth: 66, // envelope width (% of column)
		envelopeShift: -0.02, // moves the envelope up (-) or down (+), x column height
		cardWidth: 74, // card width (% of envelope width)
		maxVisible: 4, // cards shown in the pile
		restDepth: 0.02,
		pileScale: 0.86,
		pileBottom: 0.35, // bottom of the pile, x envelope height from the envelope top
		pileStep: 0.035,
		rowGap: 16, // space between cards in the row (px)
		rowHeight: 0.64, // card height in the row (x column height)
	},

	// All times in seconds
	anim: {
		lift: 0.5,
		liftScale: 1.03, // the envelope grows a little while it lifts
		stackLift: 0.03, // the cards rise slightly inside the envelope (x envelope width)
		stackLiftAt: 0.7, // ...when the flap is this far through its turn
		cross: 0.35,
		flap: 1.9,
		perspective: 1.3,
		cardsAfter: 2.0, // cards start this long after the flap starts turning (flap 1.9s + 0.1s)
		cardUp: 1.5,
		cardSettle: 1.0,
		cardStagger: 0.1,
		cardStaggerTotal: 1.2,
		row: 1.0, // the row folding back into the pile
		rowOpen: 1.9,
		rowOpenStagger: 0.16,
		openSpeed: 1,
		closeSpeed: 1,
	},

	timing: { entrance: 1100, hintDelay: 2000, peek: 900, peekDelay: 1200, viewerIn: 450, viewerOut: 380 },
};

// Sample details for the demo page. A real customer's details replace this later.
export const hayaDemoInvitation = {
	couple: { skipBride: false, brideName: "Maria Rehman", brideParents: "Muhammad Rehman Asghar", groomName: "Ahtesham Mughal", groomParents: "Muhammad Sahil Mughal" },
	events: [
		{ id: "nikkah", date: "2026-12-09", time: "22:30", venue: "Paradise Marquee, Rawalpindi" },
		{ id: "dholki", date: "2026-12-10", time: "22:00", venue: "Paradise Marquee, Rawalpindi" },
		{ id: "qawaali", date: "2026-12-11", time: "21:00", venue: "Paradise Marquee, Rawalpindi" },
		{ id: "mehndi", date: "2026-12-12", time: "20:00", venue: "Paradise Marquee, Rawalpindi" },
		{ id: "baraat", date: "2026-12-13", time: "22:30", venue: "Paradise Marquee, Rawalpindi" },
		{ id: "walima", date: "2026-12-14", time: "22:30", venue: "Paradise Marquee, Rawalpindi" },
	],
	hosts: [
		{ name: "Sadiq Raza Khan", phone: "0300 1111111" },
		{ name: "Bilal Ahmed Sheikh", phone: "0300 2222222" },
		{ name: "Usman Ghani Malik", phone: "0300 3333333" },
	],
	seatRows: [
		{ id: "baraat", n: 2 },
		{ id: "mehndi", n: 0 },
		{ id: "walima", n: 0 },
	],
	footer: { mode: "couple", family: "" },
	guest: "Shaheer Aslam & Family",
};
