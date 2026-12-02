// Haya card layout. x, maxW and size are fractions of the card WIDTH; y and lh are fractions of the card HEIGHT.
// Bigger y = lower, bigger x = further right, bigger size = larger text.
export const haya = {
	id: "envelope-haya",
	name: "Haya",
	color: "#276041",
	maxHosts: 6,
	events: [
		{ id: "nikkah", label: "Nikkah", title: "Nikkah Ceremony" },
		{ id: "mehndi", label: "Mehndi", title: "Mehndi Ceremony" },
		{ id: "qawaali", label: "Qawali Night", title: "Qawali Night" },
		{ id: "baraat", label: "Baraat", title: "Baraat Ceremony" },
		{ id: "walima", label: "Walima", title: "Walima Ceremony" },
		{ id: "dholki", label: "Dholki", title: "Dholki Ceremony" },
		{ id: "mayun", label: "Mayun", title: "Mayun Ceremony" },
		{ id: "rukhsati", label: "Rukhsati", title: "Rukhsati" },
		{ id: "shalima", label: "Shalima", title: "Shalima" },
		{ id: "shendi", label: "Shendi", title: "Shendi Ceremony" },
		{ id: "bridalshower", label: "Bridal Shower", title: "Bridal Shower" },
		{ id: "engagement", label: "Engagement", title: "Engagement Ceremony" },
		{ id: "baatpakki", label: "Baat Pakki", title: "Baat Pakki" },
	],
	eventLayout: {
		bg: ["/haya-event-bg-preview.jpg"],
		fields: {
			title: { x: 0.509, y: 0.4115, size: 0.0416, maxW: 0.36, font: "Berkshire Swash", weight: 400 },
			groomName: { x: 0.505, y: 0.493, size: 0.058, maxW: 0.66, font: "Unna", weight: 700 },
			groomParents: { x: 0.505, y: 0.521, size: 0.0228, maxW: 0.62, font: "Unna", weight: 700 },
			brideName: { x: 0.505, y: 0.5775, size: 0.058, maxW: 0.66, font: "Unna", weight: 700 },
			brideParents: { x: 0.505, y: 0.6065, size: 0.0228, maxW: 0.62, font: "Unna", weight: 700 },
			month: { x: 0.5, y: 0.642, size: 0.0325, maxW: 0.4, font: "Unna", weight: 700 },
			dayName: { x: 0.337, y: 0.682, size: 0.0311, maxW: 0.17, font: "Unna", weight: 700 },
			date: { x: 0.497, y: 0.68, size: 0.051, maxW: 0.12, font: "Unna", weight: 700 },
			time: { x: 0.64, y: 0.681, size: 0.0311, maxW: 0.175, font: "Unna", weight: 700 },
			year: { x: 0.5, y: 0.717, size: 0.0325, maxW: 0.2, font: "Unna", weight: 700 },
			venue: { x: 0.511, y: 0.765, size: 0.0298, maxW: 0.6, lh: 0.0241, font: "Unna", weight: 700 },
		},
	},
	// The blank greeting card already has the fixed words; only the guest's name is added.
	guestLayout: {
		bg: ["/haya-guest-bg.jpg"],
		field: { x: 0.5135, y: 0.421, wrapY: 0.4182, gap: 0.0806, size: 0.058, maxW: 0.62, font: "Berkshire Swash", weight: 400 },
	},
	hostsLayout: {
		bg: ["/haya-hosts-bg-preview.jpg"],
		field: { x: 0.511, centerY: 0.559, size: 0.0273, maxW: 0.66, font: "Unna", weight: 700 },
	},
};
