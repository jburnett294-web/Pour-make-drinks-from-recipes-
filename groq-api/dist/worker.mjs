//#region src/lib/drink-catalogue.ts
var e = [
	{
		id: "vodka",
		label: "Vodka",
		color: "#D4EEF5",
		category: "liquors"
	},
	{
		id: "gin",
		label: "Gin",
		color: "#C5E6D0",
		category: "liquors"
	},
	{
		id: "tequila",
		label: "Tequila",
		color: "#E6E8C5",
		category: "liquors"
	},
	{
		id: "rum",
		label: "White rum",
		color: "#F1E4C8",
		category: "liquors"
	},
	{
		id: "brandy",
		label: "Brandy",
		color: "#A95E36",
		category: "liquors"
	},
	{
		id: "cachaca",
		label: "Cachaca",
		color: "#D9D4A0",
		category: "liquors"
	},
	{
		id: "cognac",
		label: "Cognac",
		color: "#A95E36",
		category: "liquors"
	},
	{
		id: "dark-rum",
		label: "Dark rum",
		color: "#75452D",
		category: "liquors"
	},
	{
		id: "irish-whiskey",
		label: "Irish whiskey",
		color: "#C28A47",
		category: "liquors"
	},
	{
		id: "mezcal",
		label: "Mezcal",
		color: "#B3A57A",
		category: "liquors"
	},
	{
		id: "overproof-rum",
		label: "Overproof rum",
		color: "#D89445",
		category: "liquors"
	},
	{
		id: "pisco",
		label: "Pisco",
		color: "#E5D9B5",
		category: "liquors"
	},
	{
		id: "reposado-tequila",
		label: "Tequila reposado",
		color: "#D6A84A",
		category: "liquors"
	},
	{
		id: "anejo-tequila",
		label: "Tequila anejo",
		color: "#B87638",
		category: "liquors"
	},
	{
		id: "rye-whiskey",
		label: "Rye whiskey",
		color: "#A85E32",
		category: "liquors"
	},
	{
		id: "scotch-whisky",
		label: "Scotch whisky",
		color: "#B77835",
		category: "liquors"
	},
	{
		id: "flavored-vodka",
		label: "Flavored vodka",
		color: "#D4EEF5",
		category: "liquors"
	},
	{
		id: "bourbon",
		label: "Bourbon",
		color: "#B96A3B",
		category: "liquors"
	},
	{
		id: "triple-sec",
		label: "Triple sec",
		color: "#E0A82E",
		category: "liqueurs"
	},
	{
		id: "orange-liqueur",
		label: "Orange liqueur",
		color: "#E89136",
		category: "liqueurs"
	},
	{
		id: "coffee-liqueur",
		label: "Coffee liqueur",
		color: "#684331",
		category: "liqueurs"
	},
	{
		id: "amaretto",
		label: "Amaretto",
		color: "#9B5B3B",
		category: "liqueurs"
	},
	{
		id: "elderflower",
		label: "Elderflower liqueur",
		color: "#D8D7A3",
		category: "liqueurs"
	},
	{
		id: "aperol",
		label: "Aperol",
		color: "#E97531",
		category: "liqueurs"
	},
	{
		id: "benedictine",
		label: "Bénédictine",
		color: "#C88A32",
		category: "liqueurs"
	},
	{
		id: "campari",
		label: "Campari",
		color: "#CE2E3B",
		category: "liqueurs"
	},
	{
		id: "cherry-heering",
		label: "Cherry Heering",
		color: "#7F1D3A",
		category: "liqueurs"
	},
	{
		id: "creme-cacao-dark",
		label: "Crème de cacao (dark)",
		color: "#5B3A2E",
		category: "liqueurs"
	},
	{
		id: "creme-cacao-white",
		label: "Crème de cacao (white)",
		color: "#D8C7A3",
		category: "liqueurs"
	},
	{
		id: "creme-cassis",
		label: "Crème de cassis",
		color: "#45304D",
		category: "liqueurs"
	},
	{
		id: "creme-menthe",
		label: "Crème de menthe",
		color: "#4BA878",
		category: "liqueurs"
	},
	{
		id: "creme-violette",
		label: "Crème de violette",
		color: "#9273B8",
		category: "liqueurs"
	},
	{
		id: "green-chartreuse",
		label: "Green Chartreuse",
		color: "#B3C84F",
		category: "liqueurs"
	},
	{
		id: "limoncello",
		label: "Limoncello",
		color: "#E7D44A",
		category: "liqueurs"
	},
	{
		id: "maraschino",
		label: "Maraschino liqueur",
		color: "#D04759",
		category: "liqueurs"
	},
	{
		id: "peach-schnapps",
		label: "Peach schnapps",
		color: "#F1A56B",
		category: "liqueurs"
	},
	{
		id: "raspberry-liqueur",
		label: "Raspberry liqueur",
		color: "#A82F62",
		category: "liqueurs"
	},
	{
		id: "blue-curacao",
		label: "Blue curacao",
		color: "#3C8DCE",
		category: "liqueurs"
	},
	{
		id: "cointreau",
		label: "Cointreau",
		color: "#E99B39",
		category: "liqueurs"
	},
	{
		id: "dry-curacao",
		label: "Dry curacao",
		color: "#D88434",
		category: "liqueurs"
	},
	{
		id: "drambuie",
		label: "Drambuie",
		color: "#B98332",
		category: "liqueurs"
	},
	{
		id: "frangelico",
		label: "Frangelico",
		color: "#9A613A",
		category: "liqueurs"
	},
	{
		id: "grand-marnier",
		label: "Grand Marnier",
		color: "#BC5429",
		category: "liqueurs"
	},
	{
		id: "kahlua",
		label: "Kahlúa",
		color: "#633B2C",
		category: "liqueurs"
	},
	{
		id: "midori",
		label: "Midori",
		color: "#64A83C",
		category: "liqueurs"
	},
	{
		id: "orange-curacao",
		label: "Orange curacao",
		color: "#E89136",
		category: "liqueurs"
	},
	{
		id: "sambuca",
		label: "Sambuca",
		color: "#E9E6D6",
		category: "liqueurs"
	},
	{
		id: "st-germain",
		label: "St-Germain",
		color: "#D7C890",
		category: "liqueurs"
	},
	{
		id: "lime-juice",
		label: "Lime juice",
		color: "#B7D97A",
		category: "juices"
	},
	{
		id: "lemon-juice",
		label: "Lemon juice",
		color: "#F6E36B",
		category: "juices"
	},
	{
		id: "orange-juice",
		label: "Orange juice",
		color: "#F2A33A",
		category: "juices"
	},
	{
		id: "pineapple-juice",
		label: "Pineapple juice",
		color: "#F4D35E",
		category: "juices"
	},
	{
		id: "cranberry-juice",
		label: "Cranberry juice",
		color: "#B92E4A",
		category: "juices"
	},
	{
		id: "grapefruit-juice",
		label: "Grapefruit juice",
		color: "#F28C83",
		category: "juices"
	},
	{
		id: "apple-juice",
		label: "Apple juice",
		color: "#CFE27D",
		category: "juices"
	},
	{
		id: "tomato-juice",
		label: "Tomato juice",
		color: "#D85C48",
		category: "juices"
	},
	{
		id: "egg-white",
		label: "Egg white",
		color: "#F4F0DC",
		category: "other"
	},
	{
		id: "heavy-cream",
		label: "Heavy cream",
		color: "#F3E7C9",
		category: "other"
	},
	{
		id: "coconut-cream",
		label: "Coconut cream",
		color: "#EFE5C9",
		category: "other"
	},
	{
		id: "cold-brew",
		label: "Cold brew coffee",
		color: "#704331",
		category: "other"
	},
	{
		id: "espresso",
		label: "Espresso",
		color: "#513629",
		category: "other"
	},
	{
		id: "tea",
		label: "Brewed tea",
		color: "#B9823B",
		category: "other"
	},
	{
		id: "water",
		label: "Water",
		color: "#C5EAF1",
		category: "other"
	},
	{
		id: "cherry-juice",
		label: "Cherry juice",
		color: "#9D2441",
		category: "juices"
	},
	{
		id: "coconut-water",
		label: "Coconut water",
		color: "#E8E3C9",
		category: "juices"
	},
	{
		id: "passion-fruit-juice",
		label: "Passion fruit juice",
		color: "#ECA82C",
		category: "juices"
	},
	{
		id: "peach-juice",
		label: "Peach juice",
		color: "#F3AC82",
		category: "juices"
	},
	{
		id: "pear-juice",
		label: "Pear juice",
		color: "#C9D77D",
		category: "juices"
	},
	{
		id: "pomegranate-juice",
		label: "Pomegranate juice",
		color: "#A92743",
		category: "juices"
	},
	{
		id: "watermelon-juice",
		label: "Watermelon juice",
		color: "#E95765",
		category: "juices"
	},
	{
		id: "white-grapefruit-juice",
		label: "White grapefruit juice",
		color: "#F2B09B",
		category: "juices"
	},
	{
		id: "yuzu-juice",
		label: "Yuzu juice",
		color: "#D6D445",
		category: "juices"
	},
	{
		id: "club-soda",
		label: "Club soda",
		color: "#BCE5EF",
		category: "mixers"
	},
	{
		id: "cola",
		label: "Cola",
		color: "#704331",
		category: "mixers"
	},
	{
		id: "ginger-ale",
		label: "Ginger ale",
		color: "#D7B36A",
		category: "mixers"
	},
	{
		id: "ginger-beer",
		label: "Ginger beer",
		color: "#C98E3B",
		category: "mixers"
	},
	{
		id: "lemon-lime-soda",
		label: "Lemon-lime soda",
		color: "#D8E98A",
		category: "mixers"
	},
	{
		id: "sour-mix",
		label: "Sour mix",
		color: "#E2D078",
		category: "mixers"
	},
	{
		id: "sparkling-water",
		label: "Sparkling water",
		color: "#C8EAF1",
		category: "mixers"
	},
	{
		id: "soda-water",
		label: "Soda water",
		color: "#CFE9F2",
		category: "mixers"
	},
	{
		id: "tonic-water",
		label: "Tonic water",
		color: "#E8E5C9",
		category: "mixers"
	},
	{
		id: "dry-vermouth",
		label: "Dry vermouth",
		color: "#D7D2A5",
		category: "wines"
	},
	{
		id: "lillet-blanc",
		label: "Lillet Blanc",
		color: "#E6D9A7",
		category: "wines"
	},
	{
		id: "port",
		label: "Port",
		color: "#722C42",
		category: "wines"
	},
	{
		id: "sherry",
		label: "Sherry",
		color: "#B2763D",
		category: "wines"
	},
	{
		id: "sparkling-wine",
		label: "Sparkling wine",
		color: "#E6DCA8",
		category: "wines"
	},
	{
		id: "sweet-vermouth",
		label: "Sweet vermouth",
		color: "#8E3D43",
		category: "wines"
	},
	{
		id: "creme-banana",
		label: "Creme de banana",
		color: "#D9BE67",
		category: "liqueurs"
	},
	{
		id: "creme-mure",
		label: "Creme de mure",
		color: "#63344D",
		category: "liqueurs"
	},
	{
		id: "galliano",
		label: "Galliano",
		color: "#D8B739",
		category: "liqueurs"
	},
	{
		id: "licor-43",
		label: "Licor 43",
		color: "#DDAE43",
		category: "liqueurs"
	},
	{
		id: "pama",
		label: "Pomegranate liqueur",
		color: "#A92743",
		category: "liqueurs"
	},
	{
		id: "pimento-dram",
		label: "Pimento dram",
		color: "#A56535",
		category: "liqueurs"
	},
	{
		id: "simple-syrup",
		label: "Simple syrup",
		color: "#E9D7A5",
		category: "syrups"
	},
	{
		id: "agave-syrup",
		label: "Agave syrup",
		color: "#C8A456",
		category: "syrups"
	},
	{
		id: "demerara-syrup",
		label: "Demerara syrup",
		color: "#A86E36",
		category: "syrups"
	},
	{
		id: "grenadine",
		label: "Grenadine",
		color: "#C8203A",
		category: "syrups"
	},
	{
		id: "honey-syrup",
		label: "Honey syrup",
		color: "#E0AE35",
		category: "syrups"
	},
	{
		id: "maple-syrup",
		label: "Maple syrup",
		color: "#A7612D",
		category: "syrups"
	},
	{
		id: "orgeat",
		label: "Orgeat",
		color: "#E6D5B5",
		category: "syrups"
	},
	{
		id: "passion-fruit-syrup",
		label: "Passion fruit syrup",
		color: "#E99A2E",
		category: "syrups"
	},
	{
		id: "vanilla-syrup",
		label: "Vanilla syrup",
		color: "#D9C497",
		category: "syrups"
	},
	{
		id: "aromatic-bitters",
		label: "Aromatic bitters",
		color: "#7A3929",
		category: "bitters"
	},
	{
		id: "chocolate-bitters",
		label: "Chocolate bitters",
		color: "#594034",
		category: "bitters"
	},
	{
		id: "grapefruit-bitters",
		label: "Grapefruit bitters",
		color: "#D78B68",
		category: "bitters"
	},
	{
		id: "orange-bitters",
		label: "Orange bitters",
		color: "#C9782F",
		category: "bitters"
	},
	{
		id: "basil",
		label: "Basil leaves",
		color: "#448D53",
		category: "garnishes"
	},
	{
		id: "mint",
		label: "Mint leaves",
		color: "#42A86B",
		category: "garnishes"
	},
	{
		id: "rosemary",
		label: "Rosemary sprig",
		color: "#52774D",
		category: "garnishes"
	},
	{
		id: "thyme",
		label: "Thyme sprig",
		color: "#809553",
		category: "garnishes"
	},
	{
		id: "blackberries",
		label: "Blackberries",
		color: "#63344D",
		category: "garnishes"
	},
	{
		id: "cocktail-cherry",
		label: "Cocktail cherry",
		color: "#BA263D",
		category: "garnishes"
	},
	{
		id: "cucumber-ribbon",
		label: "Cucumber ribbon",
		color: "#87B95B",
		category: "garnishes"
	},
	{
		id: "lemon-wheel",
		label: "Lemon wheel",
		color: "#F3D84F",
		category: "garnishes"
	},
	{
		id: "lime-wedge",
		label: "Lime wedge",
		color: "#9EC95B",
		category: "garnishes"
	},
	{
		id: "olives",
		label: "Olives",
		color: "#718546",
		category: "garnishes"
	},
	{
		id: "orange-peel",
		label: "Orange peel",
		color: "#E88B32",
		category: "garnishes"
	},
	{
		id: "pineapple-wedge",
		label: "Pineapple wedge",
		color: "#E8C648",
		category: "garnishes"
	},
	{
		id: "strawberry",
		label: "Strawberry",
		color: "#D94A55",
		category: "garnishes"
	},
	{
		id: "citrus-twist",
		label: "Citrus twist",
		color: "#E5C94D",
		category: "garnishes"
	},
	{
		id: "cinnamon-stick",
		label: "Cinnamon stick",
		color: "#A45C38",
		category: "garnishes"
	},
	{
		id: "dehydrated-citrus",
		label: "Dehydrated citrus wheel",
		color: "#D9A246",
		category: "garnishes"
	},
	{
		id: "edible-flower",
		label: "Edible flower",
		color: "#C47BB2",
		category: "garnishes"
	},
	{
		id: "mint-sprig",
		label: "Mint sprig",
		color: "#42A86B",
		category: "garnishes"
	},
	{
		id: "onion-garnish",
		label: "Cocktail onion",
		color: "#D8D4AE",
		category: "garnishes"
	},
	{
		id: "sugar-rim",
		label: "Sugar rim",
		color: "#F4E6B0",
		category: "garnishes"
	},
	{
		id: "salt",
		label: "Salt",
		color: "#F3F0E3",
		category: "seasonings"
	},
	{
		id: "crushed-pepper",
		label: "Crushed pepper",
		color: "#72513F",
		category: "seasonings"
	},
	{
		id: "nutmeg",
		label: "Nutmeg",
		color: "#A4774D",
		category: "seasonings"
	},
	{
		id: "celery-salt",
		label: "Celery salt",
		color: "#A6A273",
		category: "seasonings"
	},
	{
		id: "chili-powder",
		label: "Chili powder",
		color: "#B94B32",
		category: "seasonings"
	},
	{
		id: "cinnamon",
		label: "Cinnamon",
		color: "#A45C38",
		category: "seasonings"
	},
	{
		id: "black-pepper",
		label: "Ground black pepper",
		color: "#55443A",
		category: "seasonings"
	},
	{
		id: "tajin",
		label: "Tajin",
		color: "#C94A38",
		category: "seasonings"
	},
	{
		id: "ice",
		label: "Ice",
		color: "#CDEFF8",
		category: "ice"
	},
	{
		id: "cubed-ice",
		label: "Cubed ice",
		color: "#BFE9F5",
		category: "ice"
	},
	{
		id: "large-cube-ice",
		label: "Large clear ice cube",
		color: "#B8E5F0",
		category: "ice"
	},
	{
		id: "pebble-ice",
		label: "Pebble ice",
		color: "#D7F2F7",
		category: "ice"
	},
	{
		id: "shaved-ice",
		label: "Shaved ice",
		color: "#E3F7FA",
		category: "ice"
	},
	{
		id: "sphere-ice",
		label: "Sphere ice",
		color: "#A9DFEF",
		category: "ice"
	},
	{
		id: "crushed-ice",
		label: "Crushed ice",
		color: "#D7F2F7",
		category: "ice"
	}
], t = Object.fromEntries([
	{
		id: "rocks",
		label: "Rocks glass",
		short: "Rocks",
		oz: 8,
		aspect: 1,
		outline: ["M5 7 H95 L87 95 H13 Z", "M13 91 H87"],
		clip: "M8 11 H92 L86 89 H14 Z",
		clipCss: "polygon(8% 0, 92% 0, 86% 100%, 14% 100%)",
		rim: 11,
		floor: 89,
		topL: 8,
		topR: 92,
		bottomL: 14,
		bottomR: 86
	},
	{
		id: "highball",
		label: "Highball glass",
		short: "Highball",
		oz: 12,
		aspect: .52,
		outline: ["M14 5 H86 L80 95 H20 Z", "M20 91 H80"],
		clip: "M16 9 H84 L79 91 H21 Z",
		clipCss: "polygon(16% 0, 84% 0, 79% 100%, 21% 100%)",
		rim: 9,
		floor: 91,
		topL: 16,
		topR: 84,
		bottomL: 21,
		bottomR: 79
	},
	{
		id: "cocktail",
		label: "Cocktail glass",
		short: "Cocktail",
		oz: 3.5,
		aspect: .62,
		outline: ["M6 8 H94 L53 42 L52 84 H66 L70 93 H30 L34 84 H48 L47 42 Z"],
		clip: "M8 12 H92 L53 41 H47 Z",
		clipCss: "polygon(8% 0, 92% 0, 53% 100%, 47% 100%)",
		rim: 12,
		floor: 41,
		topL: 8,
		topR: 92,
		bottomL: 47,
		bottomR: 53
	},
	{
		id: "martini",
		label: "Martini glass",
		short: "Martini",
		oz: 6,
		aspect: .72,
		outline: ["M3 6 H97 L54 46 L53 85 H69 L74 93 H26 L31 85 H47 L46 46 Z"],
		clip: "M6 10 H94 L54 45 H46 Z",
		clipCss: "polygon(6% 0, 94% 0, 54% 100%, 46% 100%)",
		rim: 10,
		floor: 45,
		topL: 6,
		topR: 94,
		bottomL: 46,
		bottomR: 54
	},
	{
		id: "coupe",
		label: "Coupe glass",
		short: "Coupe",
		oz: 6,
		aspect: .8,
		outline: ["M4 8 H96 C96 30 79 44 56 44 L52 44 L52 84 H68 L73 93 H27 L32 84 H48 L48 44 L44 44 C21 44 4 30 4 8 Z"],
		clip: "M7 11 H93 C93 29 78 41 50 41 C22 41 7 29 7 11 Z",
		clipCss: "polygon(7% 0, 93% 0, 88% 50%, 72% 88%, 28% 88%, 12% 50%)",
		rim: 11,
		floor: 41,
		topL: 7,
		topR: 93,
		bottomL: 28,
		bottomR: 72
	},
	{
		id: "flute",
		label: "Flute glass",
		short: "Flute",
		oz: 6,
		aspect: .42,
		outline: ["M30 4 H70 L68 47 L54 47 L54 85 H66 L70 93 H30 L34 85 H46 L46 47 L32 47 Z"],
		clip: "M32 8 H68 L67 47 H33 Z",
		clipCss: "polygon(32% 0, 68% 0, 67% 100%, 33% 100%)",
		rim: 8,
		floor: 47,
		topL: 32,
		topR: 68,
		bottomL: 33,
		bottomR: 67
	},
	{
		id: "wine",
		label: "Wine glass",
		short: "Wine",
		oz: 6,
		aspect: .68,
		outline: ["M18 8 C18 22 8 26 8 38 C8 50 30 52 47 52 L47 86 H33 L29 93 H71 L67 86 H53 L53 52 C70 52 92 50 92 38 C92 26 82 22 82 8 Z"],
		clip: "M20 11 C20 23 11 27 11 37 C11 48 31 51 50 51 C69 51 89 48 89 37 C89 27 80 23 80 11 Z",
		clipCss: "polygon(20% 0, 80% 0, 88% 45%, 70% 88%, 30% 88%, 12% 45%)",
		rim: 11,
		floor: 51,
		topL: 20,
		topR: 80,
		bottomL: 30,
		bottomR: 70
	},
	{
		id: "mug",
		label: "Mug",
		short: "Mug",
		oz: 12,
		aspect: .9,
		outline: [
			"M8 11 H78 L74 92 H12 Z",
			"M12 91 H74",
			"M78 26 C94 26 94 58 74 58"
		],
		clip: "M11 15 H75 L72 90 H14 Z",
		clipCss: "polygon(11% 0, 75% 0, 72% 100%, 14% 100%)",
		rim: 15,
		floor: 90,
		topL: 11,
		topR: 75,
		bottomL: 14,
		bottomR: 72
	},
	{
		id: "dispenser",
		label: "Glass jug",
		short: "Jug",
		oz: 196,
		aspect: .78,
		outline: [
			"M18 6 H82 L84 14 C88 18 90 24 90 32 L90 78 C90 90 74 94 50 94 C26 94 10 90 10 78 L10 32 C10 24 12 18 16 14 Z",
			"M48 6 V2 H52 V6",
			"M17 14 H83"
		],
		solid: [
			"M46 90 H54 V94.5 C54 96.9 52.2 98.5 50 98.5 C47.8 98.5 46 96.9 46 94.5 Z",
			"M50 76 C55.2 76 59 79.8 59 85 C59 87.2 60 88.2 61 88.8 C62.3 89.6 62.7 90.3 62.7 91 C62.7 91.9 61.9 92.5 61 92.5 H39 C38.1 92.5 37.3 91.9 37.3 91 C37.3 90.3 37.7 89.6 39 88.8 C40 88.2 41 87.2 41 85 C41 79.8 44.8 76 50 76 Z",
			"M43.2 84.5 A6.8 6.8 0 1 1 56.8 84.5 A6.8 6.8 0 1 1 43.2 84.5 Z",
			"M47.1 95.2 A2.9 2.6 0 1 1 52.9 95.2 A2.9 2.6 0 1 1 47.1 95.2 Z"
		],
		clip: "M14 18 H86 L88 32 L88 78 C88 88 72 91 50 91 C28 91 12 88 12 78 L12 32 Z",
		clipCss: "polygon(14% 0, 86% 0, 88% 25%, 88% 85%, 70% 100%, 30% 100%, 12% 85%, 12% 25%)",
		rim: 18,
		floor: 91,
		topL: 14,
		topR: 86,
		bottomL: 12,
		bottomR: 88
	}
].map((e) => [e.label, e.oz])), n = {
	liquors: 1.5,
	liqueurs: .5,
	wines: 1,
	juices: 2,
	mixers: 3,
	syrups: .5,
	other: 1,
	bitters: 2,
	seasonings: 1,
	garnishes: 1,
	ice: 1
}, r = /* @__PURE__ */ new Set([
	"bitters",
	"seasonings",
	"garnishes"
]);
function i(e) {
	return e > 8 ? "Highball glass" : e >= 4 ? "Rocks glass" : "Cocktail glass";
}
function a(e) {
	return e.some((e) => e.category === "juices" || e.category === "mixers" || e.category === "other") ? "shake" : "stir";
}
function o(e) {
	return Math.round(e.reduce((e, t) => e + (r.has(t.category) ? 0 : t.amount), 0) * 10) / 10;
}
function s(e) {
	return e.map((e) => e.category === "bitters" ? `${e.amount} ${e.amount === 1 ? "dash" : "dashes"} of ${e.label.toLowerCase()}` : e.category === "seasonings" ? `${e.amount === 1 ? "a pinch" : `${e.amount} pinches`} of ${e.label.toLowerCase()}` : `${e.amount} oz ${e.label.toLowerCase()}`).join(", ");
}
function c(e) {
	return e.length === 0 ? "" : e.length === 1 ? e[0] : `${e.slice(0, -1).join(", ")} and ${e[e.length - 1]}`;
}
function l(e, t, n) {
	let r = e.filter((e) => e.category === "mixers"), i = e.filter((e) => e.category !== "garnishes" && e.category !== "mixers"), a = i.length ? i : r, o = i.length ? r : [], l = e.filter((e) => e.category === "garnishes").map((e) => e.label.toLowerCase()), u = t === "shake" ? "Shake" : "Stir", d = t === "shake" ? "shaker" : "mixing glass", f = o.length ? `Strain into a ${n.toLowerCase()}, then top with ${c(o.map((e) => e.label.toLowerCase()))}.` : `Strain into a ${n.toLowerCase()}.`;
	return [
		`Add ${s(a)} to a ${d}.`,
		`${u} with ice for ${t === "shake" ? 10 : 15} seconds.`,
		f,
		l.length ? `Garnish with ${c(l)}.` : "Serve at once."
	];
}
//#endregion
//#region src/lib/drink-builder.ts
var u = 2, d = [
	"#E95765",
	"#F2A33A",
	"#64A83C",
	"#9273B8",
	"#D88434",
	"#3C8DCE"
], f = new Set("hey hi hello i ive we you your my me us have has got some a an the and with plus also of out that this these those there is are was were what can could should would make made do does to for in on at from it its please thanks thank want wanna looking look use using anything something any ideas idea recipe recipes drink drinks cocktail cocktails bar fridge kitchen home household pantry ingredients ingredient list here them they be will juice juices left leftover bottle bottles can cans cup cups oz ml splash little bit fresh frozen ripe cold warm good great nice glass glasses rocks tumbler highball collins coupe martini cocktail tall flute wine mug dispenser pumpkin jug old fashioned serve served nick nora".split(" ")), p = [
	[/\b(?:rocks|tumbler)\b|\bold fashioned\b/, "Rocks glass"],
	[/\b(?:highball|collins)\b|\btall glass\b/, "Highball glass"],
	[/\bflute\b|\bchampagne glass\b/, "Flute glass"],
	[/\bcoupe\b/, "Coupe glass"],
	[/\bmartini\b/, "Martini glass"],
	[/\bwine glass\b/, "Wine glass"],
	[/\bmug\b/, "Mug"],
	[/\bdispenser\b|\bpumpkin\b|\bjug\b/, "Glass jug"],
	[/\bcocktail glass\b|\bnick and nora\b/, "Cocktail glass"]
];
function m(e) {
	for (let [t, n] of p) if (t.test(e)) return n;
	return null;
}
var h = {
	"Cocktail glass": 1.5,
	"Rocks glass": 2,
	"Highball glass": 2.5,
	"Coupe glass": 1.5,
	"Martini glass": 2,
	"Flute glass": 1.5,
	"Wine glass": 1.5,
	Mug: 2,
	"Glass jug": 8
}, g = /* @__PURE__ */ new Set([
	"liquors",
	"liqueurs",
	"wines"
]), _ = (e) => !r.has(e.category) && e.category !== "ice";
function v(e, n) {
	let r = t[n];
	if (!r) return null;
	let i = e.filter(_), a = i.filter((e) => g.has(e.category)), o = i.filter((e) => !g.has(e.category));
	if (!o.length) return null;
	let s = a.reduce((e, t) => e + t.amount, 0), c = o.reduce((e, t) => e + t.amount, 0);
	if (c <= 0) return null;
	let l = Math.min(h[n] ?? 2, r - o.length * .5), u = r - l, d = (e, t, n) => Math.max(.5, Math.round(e.amount / t * n * 2) / 2), f = e.map((e) => _(e) ? g.has(e.category) ? {
		...e,
		amount: s > 0 ? d(e, s, l) : e.amount
	} : {
		...e,
		amount: d(e, c, u)
	} : { ...e }), p = f.filter(_), m = Math.round((r - p.reduce((e, t) => e + t.amount, 0)) * 2) / 2;
	if (m !== 0) {
		let e = p.filter((e) => !g.has(e.category)).sort((e, t) => t.amount - e.amount)[0];
		if (e) {
			let t = f.indexOf(e);
			f[t] = {
				...e,
				amount: Math.max(.5, e.amount + m)
			};
		}
	}
	return f;
}
var y = {
	lime: "lime-juice",
	limes: "lime-juice",
	lemon: "lemon-juice",
	lemons: "lemon-juice",
	orange: "orange-juice",
	oranges: "orange-juice",
	grapefruit: "grapefruit-juice",
	pineapple: "pineapple-juice",
	cranberry: "cranberry-juice",
	apple: "apple-juice",
	apples: "apple-juice",
	tomato: "tomato-juice",
	cherry: "cherry-juice",
	cherries: "cherry-juice",
	peach: "peach-juice",
	peaches: "peach-juice",
	pear: "pear-juice",
	pomegranate: "pomegranate-juice",
	watermelon: "watermelon-juice",
	yuzu: "yuzu-juice",
	strawberry: "strawberry",
	strawberries: "strawberry",
	mint: "mint",
	basil: "basil",
	ice: "cubed-ice",
	soda: "club-soda",
	tonic: "tonic-water",
	coke: "cola",
	ginger: "ginger-ale",
	prosecco: "sparkling-wine",
	champagne: "sparkling-wine",
	vermouth: "dry-vermouth",
	whisky: "scotch-whisky"
};
function b(e) {
	let t = [];
	for (let n of e.matchAll(/[a-z0-9]+/g)) t.push({
		word: n[0],
		at: n.index ?? 0,
		end: (n.index ?? 0) + n[0].length
	});
	return t;
}
function x(e) {
	return e.length > 4 && e.endsWith("ies") ? `${e.slice(0, -3)}y` : e.length > 3 && e.endsWith("s") && !e.endsWith("ss") ? e.slice(0, -1) : e;
}
function S(e) {
	return e.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function C(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) t.set(S(n.label), n);
	for (let [n, r] of Object.entries(y)) {
		let i = e.find((e) => e.id === r), a = S(n);
		i && !t.has(a) && t.set(a, i);
	}
	return t;
}
var w = (e) => e.charAt(0).toUpperCase() + e.slice(1);
function T(e) {
	let t = e.find((e) => e.category === "liquors" || e.category === "liqueurs"), n = (e) => /lime|lemon|grapefruit|yuzu/i.test(e), r = e.filter((e) => e.category === "juices" || e.category === "other"), i = r.find((e) => !n(e.label)) ?? r[0], a = e.some((e) => n(e.label)) ? "Sour" : e.some((e) => e.category === "mixers") ? "Cooler" : "Cocktail", o = (e) => e.replace(/\s*juice$/i, ""), s = [t ? o(t.label) : "", i ? o(i.label) : ""].filter(Boolean);
	return s.length ? `${s.join(" ")} ${a}` : "Your Custom Mix";
}
function E(e, t) {
	let s = S(e);
	if (!s) return null;
	let c = C(t), p = b(s), h = [], g = /* @__PURE__ */ new Set(), _ = (e) => {
		g.has(e.id) || (g.add(e.id), h.push(e));
	}, y = 0;
	for (let e = 0; e < p.length;) {
		let t, r = 0;
		for (let n = Math.min(4, p.length - e); n >= 1; --n) {
			let i = p.slice(e, e + n).map((e) => e.word).join(" "), a = c.get(i) ?? c.get(p.slice(e, e + n).map((e) => x(e.word)).join(" "));
			if (a) {
				t = a, r = n;
				break;
			}
		}
		if (t) {
			_({
				id: t.id,
				label: t.label,
				color: t.color,
				category: t.category,
				amount: n[t.category] ?? u,
				known: !0
			}), e += r;
			continue;
		}
		let i = p[e].word;
		i.length >= 3 && !f.has(i) && !/^\d+$/.test(i) && (_({
			id: `guessed-${i}`,
			label: w(i),
			color: d[y % d.length],
			category: "other",
			amount: u,
			known: !1
		}), y += 1), e += 1;
	}
	let E = [], D = 0;
	for (let e of h) {
		let t = r.has(e.category) || e.category === "ice" ? 0 : e.amount;
		D + t > 18 || (E.push(e), D += t);
	}
	if (E.length === 0) return null;
	let O = m(s), k = O ? v(E, O) : null, A = k ?? E, j = a(A), M = o(A), N = k ? O : i(M);
	return {
		name: T(A),
		pours: A,
		totalOz: Math.round(M * 10) / 10,
		method: j,
		glass: N,
		steps: l(A, j, N)
	};
}
//#endregion
//#region src/server/advanced-assistant.ts
var D = "https://ai.gateway.lovable.dev/v1/chat/completions", O = "openai/gpt-5.5", k = 18e3, A = 500, j = e.map((e) => `${e.label} (${e.category})`).join(", "), M = /* @__PURE__ */ new Set([
	"ice",
	"garnishes",
	"bitters",
	"seasonings"
]), N = (e, t) => typeof e == "string" ? e.trim().slice(0, t) : "", P = (e) => ({
	kind: "question",
	message: e
});
function F() {
	return [
		"You are Pour's Advanced Mixology Assistant. The app has a fixed bar. Turn a user's words into one drink the app can pour.",
		"Use only ingredients whose labels are in the BAR list. Short common names may stand for a BAR label (lime for lime juice), but never invent an ingredient.",
		"If the request names a classic cocktail, use its usual ingredients and its name.",
		"Respect requests for no alcohol, and avoid ingredients the user says they cannot have.",
		"Choose 2 to 5 ingredients. At least one must be a drink ingredient, not ice, a garnish, a bitter or a seasoning. The app sets amounts, glass and mixing method, so do not give amounts.",
		"If the request has no usable bar ingredient, or you must ask one question first, ask one short question.",
		"Return one JSON object only, with no markdown and no words around it.",
		"For a drink: {\"request\":\"comma-separated BAR ingredient names\",\"name\":\"short drink name\",\"message\":\"one or two friendly sentences\",\"note\":\"one short serving tip\"}",
		"For a question: {\"question\":\"one short question\"}",
		`BAR: ${j}`
	].join("\n");
}
function I(e) {
	return e && typeof e == "object" ? e : null;
}
function L(e) {
	let t = I(e);
	if (!t) return "";
	if (typeof t.output_text == "string") return t.output_text;
	let n = t.choices;
	if (!Array.isArray(n) || !n.length) return "";
	let r = I(I(n[0])?.message)?.content;
	return typeof r == "string" ? r : Array.isArray(r) ? r.map((e) => {
		let t = I(e);
		return typeof t?.text == "string" ? t.text : "";
	}).join("") : "";
}
function R(e) {
	let t = e.indexOf("{"), n = e.lastIndexOf("}");
	if (t < 0 || n <= t) return null;
	try {
		let r = I(JSON.parse(e.slice(t, n + 1)));
		if (!r) return null;
		let i = (e) => typeof r[e] == "string" ? r[e].trim() : "", a = {
			request: i("request"),
			name: i("name"),
			message: i("message"),
			note: i("note"),
			question: i("question")
		};
		return a.request || a.question ? a : null;
	} catch {
		return null;
	}
}
function z(t) {
	let n = N(t.question, 240);
	if (n) return P(n);
	let r = N(t.request, 300), i = r ? E(r, e) : null;
	if (!i) return P("I could not find a bar ingredient in that. Tell me what you have, like gin, lime or soda.");
	let a = i.pours.filter((e) => !M.has(e.category));
	if (!a.length) return P("I need a drink ingredient, not only ice or a garnish. Try gin, lime or juice.");
	let o = i.pours.filter((e) => e.category !== "ice" && !e.known);
	if (o.length) return P(`I could not match ${c(o.map((e) => e.label))} to the bar. Tell me what you have, like gin, lime or soda.`);
	let s = {
		...i,
		name: N(t.name, 48) || i.name
	}, l = a.map((e) => e.label), u = l.length > 3 ? `${l.slice(0, 3).join(", ")} and more` : c(l), d = s.method === "shake" ? "Shake" : "Stir", f = `I built a ${s.name} from ${u}. ${d} it, then pour it into a ${s.glass.toLowerCase()}.`;
	return {
		kind: "drink",
		message: N(t.message, 400) || f,
		note: N(t.note, 200) || "Taste it before serving. Add a little sweet or sour if it needs it.",
		plan: s
	};
}
async function B(e, t = {}) {
	let n = e.trim().slice(0, A);
	if (!n) return {
		ok: !1,
		status: 400,
		code: "failed",
		message: "Tell me what you have first."
	};
	let r = t.apiKey ?? {}.LOVABLE_API_KEY;
	if (!r) return {
		ok: !1,
		status: 503,
		code: "not_configured",
		message: "Advanced is not available yet. Use Offline until it is set up."
	};
	let i = t.model ?? {}.ADVANCED_AI_MODEL ?? O, a = t.gatewayFetch ?? fetch, o = new AbortController(), s = setTimeout(() => o.abort(), k);
	try {
		let e = await a(D, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${r}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				model: i,
				messages: [{
					role: "system",
					content: F()
				}, {
					role: "user",
					content: `User request: ${JSON.stringify(n)}`
				}],
				temperature: .35,
				max_tokens: 2e3,
				...t.jsonMode ? { response_format: { type: "json_object" } } : {}
			}),
			signal: o.signal
		});
		if (e.status === 429) return {
			ok: !1,
			status: 429,
			code: "busy",
			message: "Advanced is busy. Try again in a moment, or use Offline."
		};
		if (!e.ok) {
			let t = e.status === 401 || e.status === 403;
			return {
				ok: !1,
				status: t ? 503 : 502,
				code: t ? "not_configured" : "failed",
				message: t ? "Advanced is not available yet. Use Offline until it is set up." : "Advanced could not answer. Try again, or use Offline."
			};
		}
		let s = R(L(await e.json().catch(() => null)));
		return s ? {
			ok: !0,
			answer: z(s)
		} : {
			ok: !1,
			status: 502,
			code: "failed",
			message: "Advanced sent an answer I could not read. Use Offline."
		};
	} catch {
		return {
			ok: !1,
			status: 504,
			code: "failed",
			message: "Advanced needs the internet. Check your connection, or use Offline."
		};
	} finally {
		clearTimeout(s);
	}
}
//#endregion
//#region groq-api/worker.ts
var V = "https://api.groq.com/openai/v1/chat/completions", H = "openai/gpt-oss-120b", U = 6e4, W = 20, G = /* @__PURE__ */ new Map(), K = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, X-Pour-Plus",
	"Access-Control-Max-Age": "86400"
};
function q(e, t = 200) {
	return new Response(JSON.stringify(e), {
		status: t,
		headers: {
			...K,
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store"
		}
	});
}
function J(e) {
	let t = Date.now(), n = (G.get(e) ?? []).filter((e) => t - e < U);
	return G.set(e, n), n.length >= W || (n.push(t), !1);
}
var Y = { async fetch(e, t) {
	if (e.method === "OPTIONS") return new Response(null, {
		status: 204,
		headers: K
	});
	if (new URL(e.url).pathname !== "/api/advanced-assistant") return q({
		error: "not_found",
		message: "Not found."
	}, 404);
	if (e.method === "GET") return q({
		ok: !0,
		configured: !!t.GROQ_API_KEY
	});
	if (e.method !== "POST") return q({
		error: "method_not_allowed",
		message: "Use POST."
	}, 405);
	if (e.headers.get("x-pour-plus") !== "1") return q({
		error: "pour_plus_required",
		message: "Advanced needs Pour Plus."
	}, 402);
	let n = null;
	try {
		n = await e.json();
	} catch {
		return q({
			error: "invalid_request",
			message: "Send a drink request."
		}, 400);
	}
	let r = n && typeof n == "object" && typeof n.message == "string" ? n.message.trim() : "";
	if (!r) return q({
		error: "invalid_request",
		message: "Tell me what you have first."
	}, 400);
	if (r.length > 500) return q({
		error: "invalid_request",
		message: "Keep the request short."
	}, 400);
	if (J(e.headers.get("cf-connecting-ip") ?? "unknown")) return q({
		error: "busy",
		message: "Too many advanced requests. Wait a minute, or use Offline."
	}, 429);
	let i = t.GROQ_API_KEY;
	if (!i) return q({
		error: "not_configured",
		message: "Advanced is not available yet. Use Offline until it is set up."
	}, 503);
	let a = await B(r, {
		apiKey: i,
		model: t.GROQ_MODEL?.trim() || H,
		gatewayFetch: async (e, t) => {
			let n = t ?? {}, r = new Headers(n.headers);
			return r.set("Authorization", `Bearer ${i}`), r.set("Content-Type", "application/json"), fetch(V, {
				...n,
				headers: r
			});
		},
		jsonMode: !0
	});
	return a.ok ? q(a.answer) : q({
		error: a.code,
		message: a.message
	}, a.status);
} };
//#endregion
export { Y as default };
