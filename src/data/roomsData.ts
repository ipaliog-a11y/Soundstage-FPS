import { RoomId, RoomMetadata, TimePreset } from '../types/soundstage';

export const TIME_PRESETS: TimePreset[] = [
  { id: 'morning', label: 'Morning', hour: 8.5 },
  { id: 'afternoon', label: 'Afternoon', hour: 13.75 },
  { id: 'golden', label: 'Golden Hour', hour: 17.5 },
  { id: 'night', label: 'Night', hour: 21.5 },
];

export const ROOMS: Record<RoomId, RoomMetadata> = {
  'central-perk': {
    id: 'central-perk',
    title: 'Central Perk',
    shortLabel: 'Central Perk',
    series: 'Friends',
    eraLocation: '1994 · Stage 24 · Greenwich Village, NYC',
    spawnPosition: [0.1, 1.54, 2.85],
    spawnLookAt: [-0.05, 1.05, -1.7],
    bounds: {
      minX: -4.45,
      maxX: 4.45,
      minZ: -3.55,
      maxZ: 3.75,
    },
    colliders: [
      // Main tufted orange velvet sofa & rear console
      { minX: -1.5, maxX: 1.42, minZ: -2.42, maxZ: -1.05 },
      // Distressed mahogany coffee table
      { minX: -0.96, maxX: 0.9, minZ: -0.74, maxZ: 0.18 },
      // Iconic olive-green wingback armchair (right of orange sofa)
      { minX: 1.32, maxX: 2.32, minZ: -1.45, maxZ: -0.35 },
      // Left-side mustard velvet lounge chair & Tiffany lamp table
      { minX: -2.45, maxX: -1.42, minZ: -1.95, maxZ: -0.35 },
      // L-shaped mahogany espresso service counter & barstools along left wall
      { minX: -4.85, maxX: -2.5, minZ: -2.85, maxZ: 2.3 },
      // Forest-green structural pillars
      { minX: -2.7, maxX: -2.2, minZ: -3.12, maxZ: -2.58 },
      { minX: 2.3, maxX: 2.8, minZ: -3.12, maxZ: -2.58 },
      // Raised acoustic performance stage (back-right corner)
      { minX: 2.35, maxX: 4.85, minZ: -4.05, maxZ: -1.68 },
      // Bay-window alcove bistro tables behind sofa
      { minX: -1.85, maxX: -0.72, minZ: -3.85, maxZ: -2.75 },
      { minX: 0.82, maxX: 1.95, minZ: -3.85, maxZ: -2.75 },
      // Right-wall built-in bookcase & perimeter bistro sets
      { minX: 4.18, maxX: 4.9, minZ: -0.75, maxZ: 1.25 },
      { minX: 2.35, maxX: 3.9, minZ: 1.35, maxZ: 2.75 },
      { minX: -3.35, maxX: -1.95, minZ: 2.0, maxZ: 3.3 },
    ],
    waypoints: [
      {
        id: 'cp-lounge',
        label: 'Main Sofa Shot',
        position: [0.1, 1.54, 2.35],
        lookAt: [-0.05, 1.0, -1.65],
      },
      {
        id: 'cp-bar',
        label: 'Espresso Counter',
        position: [-1.45, 1.54, 0.95],
        lookAt: [-3.65, 1.32, -0.35],
      },
      {
        id: 'cp-window',
        label: 'Storefront Window',
        position: [0.05, 1.54, -2.72],
        lookAt: [0.05, 1.48, -4.15],
      },
      {
        id: 'cp-stage',
        label: 'Performance Stage',
        position: [1.55, 1.54, -0.95],
        lookAt: [3.55, 1.05, -2.85],
      },
    ],
    props: [
      {
        id: 'cp-orange-sofa',
        roomId: 'central-perk',
        title: 'The Tufted Orange Velvet Sofa',
        showRef: 'Season 1–10 · Center Lounge',
        category: 'Hero Furniture',
        description:
          'Pulled from the basement of the Warner Bros. prop house, this distressed burnt-orange tufted velvet couch sat dead center facing the cameras—flanked by the moss-green wingback armchair and Tiffany side lamps.',
        productionNote:
          'Its low-slung Victorian silhouette let all six friends sit together while keeping the Central Perk bay window, alcove bistro tables, and Greenwich Village streetscape clearly visible behind them.',
        actionLabel: 'Settle Into the Cushion',
        soundEffect: 'sofa-creak',
        anchor: [-0.05, 0.8, -1.6],
        cameraPos: [0.15, 1.42, 0.85],
        cameraTarget: [-0.05, 0.78, -1.6],
      },
      {
        id: 'cp-coffee-table',
        roomId: 'central-perk',
        title: 'The Reserved Coffee Table',
        showRef: 'Recurring Detail · Oversized Mugs',
        category: 'Set Dressing',
        description:
          'A low distressed walnut coffee table permanently dressed with oversized mismatched ceramic mugs, saucers, stacked magazines, and a yellow-framed "RESERVED" tent card.',
        productionNote:
          'Set dressers selected extra-large European café mugs so the drinks remained unmistakably readable on 1990s standard-definition television screens.',
        actionLabel: 'Clink Ceramic Mugs',
        soundEffect: 'mug-clink',
        anchor: [-0.04, 0.54, -0.28],
        cameraPos: [0.78, 1.24, 1.02],
        cameraTarget: [-0.04, 0.52, -0.28],
      },
      {
        id: 'cp-espresso-machine',
        roomId: 'central-perk',
        title: 'Brass & Chrome Espresso Counter',
        showRef: 'Left Service Bar · Gunther’s Station',
        category: 'Practical Prop',
        description:
          'The dark mahogany and forest-green service counter crowned with a brass-domed Italian espresso tower, glass pastry & cake cases, biscotti jars, overhead "SERVICE" soffit, and lined-up velvet barstools.',
        productionNote:
          'The espresso machine stayed unplugged during live studio tapings so boiler steam never bled into boom microphones—steam hisses were mixed in post-production.',
        actionLabel: 'Pull Espresso Steam',
        soundEffect: 'espresso-steam',
        anchor: [-3.58, 1.38, -0.5],
        cameraPos: [-1.75, 1.52, -0.15],
        cameraTarget: [-3.58, 1.35, -0.5],
      },
      {
        id: 'cp-chalkboard',
        roomId: 'central-perk',
        title: 'Hanging Chalkboard Menus',
        showRef: 'Back Bar · Daily Roasts',
        category: 'Graphic Detail',
        description:
          'Hand-lettered slate menu boards suspended beside the antique back-bar mirror, Italian syrup bottles, and racks of café mugs against exposed brick and burgundy accent walls.',
        productionNote:
          'Artwork and chalkboard specials rotated subtly across seasons, while eclectic gilded oil paintings filled the surrounding red brick piers.',
        actionLabel: 'Update Daily Special',
        soundEffect: 'chalk-write',
        anchor: [-4.58, 2.18, -0.78],
        cameraPos: [-1.85, 1.72, -0.45],
        cameraTarget: [-4.58, 2.14, -0.78],
      },
      {
        id: 'cp-stage-guitar',
        roomId: 'central-perk',
        title: 'Acoustic Performance Stage',
        showRef: 'Back-Right Corner · Open Mic',
        category: 'Signature Prop',
        description:
          'A low raised timber corner platform backed by crimson velvet curtains, dressed with a wooden stool, chrome microphone, lyric stand, open tip-filled guitar case, and Phoebe’s dreadnought guitar.',
        productionNote:
          'Tucked intentionally beside the bay window and green structural column, the intimate corner stage hosted dozens of original eccentric folk songs.',
        actionLabel: 'Strum Acoustic Chord',
        soundEffect: 'guitar-strum',
        anchor: [3.55, 0.95, -2.85],
        cameraPos: [1.85, 1.44, -1.35],
        cameraTarget: [3.55, 0.92, -2.85],
      },
      {
        id: 'cp-storefront-window',
        roomId: 'central-perk',
        title: 'Central Perk Bay Window & Street',
        showRef: 'Center-Back Storefront · Bedford St.',
        category: 'Architectural Icon',
        description:
          'The towering emerald-framed multi-pane storefront window beside the glass entrance door, bearing the reversed "CENTRAL PERK" gold-and-green emblem looking onto Manhattan brownstones.',
        productionNote:
          'Outside the window on Stage 24 stood a full forced-perspective New York streetscape lit on separate day, golden-hour, and night studio dimmers.',
        actionLabel: 'Ring Entrance Door Chime',
        soundEffect: 'street-bell',
        anchor: [0.05, 1.88, -3.85],
        cameraPos: [0.08, 1.54, -2.28],
        cameraTarget: [0.05, 1.78, -4.0],
      },
    ],
  },

  'seinfeld-5a': {
    id: 'seinfeld-5a',
    title: 'Apartment 5A',
    shortLabel: 'Apartment 5A',
    series: 'Seinfeld',
    eraLocation: '1991 · 129 W. 81st St · Upper West Side, NYC',
    spawnPosition: [0.12, 1.52, 3.05],
    spawnLookAt: [-0.18, 1.12, -1.45],
    bounds: {
      minX: -4.0,
      maxX: 3.9,
      minZ: -3.28,
      maxZ: 3.45,
    },
    colliders: [
      // Open galley kitchen half-wall pass-through counter & stools (left side)
      { minX: -4.4, maxX: -1.5, minZ: -0.82, maxZ: 0.42 },
      // Kitchen back counters, gas range & fridge (far left)
      { minX: -4.4, maxX: -2.02, minZ: -3.9, maxZ: -1.62 },
      // Small round oak dining table & chairs between kitchen & sofa
      { minX: -2.25, maxX: -0.92, minZ: 0.92, maxZ: 2.2 },
      // Iconic slate-teal three-seat sofa & end table (center-right)
      { minX: -0.5, maxX: 0.68, minZ: -0.32, maxZ: 2.75 },
      // Tan armchair diagonally across from sofa
      { minX: 0.9, maxX: 1.88, minZ: -1.32, maxZ: -0.32 },
      // Oak-and-glass coffee table in front of sofa
      { minX: 0.95, maxX: 1.9, minZ: 0.16, maxZ: 1.62 },
      // Compact computer desk nook by the right window
      { minX: 2.28, maxX: 4.2, minZ: -3.45, maxZ: -1.9 },
      // Wide oak entertainment center & VHS bookcase (right-foreground wall)
      { minX: 3.42, maxX: 4.4, minZ: -0.18, maxZ: 2.48 },
    ],
    waypoints: [
      {
        id: 'sf-center',
        label: 'Classic TV View',
        position: [0.12, 1.52, 2.95],
        lookAt: [-0.18, 1.08, -1.45],
      },
      {
        id: 'sf-kitchen',
        label: 'Galley Kitchen',
        position: [-0.95, 1.52, 0.72],
        lookAt: [-3.25, 1.32, -2.35],
      },
      {
        id: 'sf-hallway',
        label: 'Door & Hallway Bike',
        position: [-0.15, 1.52, -1.45],
        lookAt: [0.05, 1.42, -3.65],
      },
      {
        id: 'sf-desk',
        label: 'Window Computer Nook',
        position: [1.65, 1.52, -1.65],
        lookAt: [3.15, 1.12, -2.75],
      },
    ],
    props: [
      {
        id: 'sf-cereal-shelf',
        roomId: 'seinfeld-5a',
        title: 'The Legendary Cereal Shelf',
        showRef: 'Left Galley Kitchen · Open Shelves',
        category: 'Signature Prop',
        description:
          'Rows of vivid 1990s breakfast cereal boxes neatly aligned above white subway tile, the 4-burner gas range, and muted gray-blue cabinetry—reflecting Jerry’s round-the-clock devotion to cold cereal.',
        productionNote:
          'Production designer Thomas Azzari kept the apartment walls neutral putty-gray specifically so the bright primary-color cereal boxes popped on camera.',
        actionLabel: 'Pour a Bowl of Cereal',
        soundEffect: 'cereal-pour',
        anchor: [-3.45, 1.92, -3.4],
        cameraPos: [-2.05, 1.58, -1.55],
        cameraTarget: [-3.45, 1.82, -3.4],
      },
      {
        id: 'sf-front-door',
        roomId: 'seinfeld-5a',
        title: 'Kramer’s Angled Front Door & Intercom',
        showRef: 'Back-Left-Center · Angled Entry Wall',
        category: 'Architectural Icon',
        description:
          'Set on its unmistakable 25-degree angled hallway wall, the dove-gray trimmed entry door features double brass deadbolts, peephole, and the white lobby intercom buzzer right beside it.',
        productionNote:
          'Architects have famously noted the set is physically impossible—the straight corridor outside this angled door would slice directly through Jerry’s kitchen wall.',
        actionLabel: 'Buzz Lobby Intercom',
        soundEffect: 'intercom-buzz',
        anchor: [-1.12, 1.34, -3.28],
        cameraPos: [-0.35, 1.52, -1.55],
        cameraTarget: [-1.12, 1.3, -3.28],
      },
      {
        id: 'sf-klein-bike',
        roomId: 'seinfeld-5a',
        title: 'Wall-Mounted Green Klein Bike',
        showRef: 'Center-Back Hallway · Season 3–9',
        category: 'Hero Prop',
        description:
          'Jerry’s metallic green aluminum Klein mountain bike hanging high beside the recessed bathroom and bedroom corridor—one of television’s most iconic never-ridden props.',
        productionNote:
          'Mounted cleanly above head height next to the inner hallway, the bike became a visual signature framing hundreds of living-room entrances.',
        actionLabel: 'Ring Handlebar Bell',
        soundEffect: 'bike-bell',
        anchor: [0.68, 1.7, -3.6],
        cameraPos: [0.68, 1.54, -1.75],
        cameraTarget: [0.68, 1.66, -3.6],
      },
      {
        id: 'sf-blue-sofa',
        roomId: 'seinfeld-5a',
        title: 'Slate-Teal Couch & Glass Coffee Table',
        showRef: 'Living Area · Central Seating',
        category: 'Hero Furniture',
        description:
          'The structured slate-teal three-seat sofa facing the television wall, paired with the tan armchair, end-table lamp, and oak-and-glass coffee table holding remotes, magazines, and a cereal bowl.',
        productionNote:
          'Positioned centrally beside the small round oak dining table, the sofa anchored ensemble scenes while keeping clean sightlines back to the front door and kitchen.',
        actionLabel: 'Play Classic Bass Sting',
        soundEffect: 'slap-bass',
        anchor: [0.1, 0.78, 0.88],
        cameraPos: [2.15, 1.44, 2.25],
        cameraTarget: [0.1, 0.74, 0.88],
      },
      {
        id: 'sf-computer-desk',
        roomId: 'seinfeld-5a',
        title: 'Window Computer Nook',
        showRef: 'Right Window Corner · Writing Desk',
        category: 'Period Tech',
        description:
          'Jerry’s compact oak desk tucked beside the tall Upper West Side Venetian-blind window and cast-iron radiator, outfitted with a vintage Macintosh CRT, answering machine, yellow legal pad, and green banker’s lamp.',
        productionNote:
          'Across nine seasons, the desk quietly evolved through real 1990s Apple hardware—always sitting beside the window overlooking West 81st Street.',
        actionLabel: 'Boot Retro Workstation',
        soundEffect: 'computer-boot',
        anchor: [3.15, 1.06, -2.75],
        cameraPos: [1.75, 1.42, -1.5],
        cameraTarget: [3.15, 1.04, -2.75],
      },
      {
        id: 'sf-media-shelf',
        roomId: 'seinfeld-5a',
        title: 'Entertainment Wall, VHS & Superman Nod',
        showRef: 'Right Wall · Collector Shelves',
        category: 'Set Dressing',
        description:
          'Wide oak shelves packed with 72 color-coded 1990s VHS cassettes and books, VCR deck, black stereo receiver with speakers, a bulky CRT television, and Jerry’s beloved Superman figurine.',
        productionNote:
          'Every episode hid at least one subtle nod to Superman somewhere in Apartment 5A—most famously standing guard right on the living-room bookshelf.',
        actionLabel: 'Inspect Refrigerator Hum',
        soundEffect: 'fridge-hum',
        anchor: [3.8, 1.12, 1.15],
        cameraPos: [2.05, 1.42, 1.15],
        cameraTarget: [3.8, 1.12, 1.15],
      },
    ],
  },
};

export const ROOM_ORDER: RoomId[] = ['central-perk', 'seinfeld-5a'];
