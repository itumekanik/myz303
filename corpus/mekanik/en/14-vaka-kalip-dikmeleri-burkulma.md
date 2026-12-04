---
dal: mekanik
tur: vaka
baslik: Buckling of the Props Under a Slab Formwork
dil: en
kaynak: 14-vaka-kalip-dikmeleri-burkulma.md
---

# Buckling of the Props Under a Slab Formwork

A five-storey residential building in a district town was having the slab of its third floor poured by pump one morning. The slab was 20 cm thick and the storey height was 3.40 m. The formwork was carried by adjustable steel tube props. They stood on a 1.5 m × 1.5 m grid, and each was made of two telescoping tubes, extended to about 3.00 m between the underside of the formwork and the floor. The pour had been planned as four hours of work, and the first two went without trouble.

## Noticing the problem

At the end of the second hour, at the corner where the pump hose was discharging, the timber formwork joists began to sag visibly at midspan. The formwork carpenter noticed that the prop row nearest the discharge point was bowing sideways at mid-height. Sighted along its length, a prop was no longer straight but bowed in a shallow arc. He shouted a warning, the pump was shut off, and the workers on the floor below were taken out of the building. Within a minute the sag grew a little more; when measured, the props had moved sideways about 4 cm at mid-height and the joists had deflected 4–5 cm. There was no collapse and nobody was hurt. About two thirds of the slab had been poured.

## First response

The site manager talked to the engineer by phone and set the order of work. First they banned entry to the floor below. Then they placed additional props between the bowing ones. Each extra prop was set first without load; once it touched the joist, its screw was tightened a little. The bowed props were left alone. After that, horizontal ties and diagonal braces were installed in both directions. The formwork did not recover its shape, but the sagging stopped. The concrete already placed was left where it was; removing part of it was judged more dangerous. The next morning the engineer who had prepared the project came to the site with the formwork plan in hand.

## Investigation

When the plan was opened, it showed that the props were to be tied together at mid-height with horizontal ties in two directions and held by diagonal braces. On site there were horizontal ties in only one direction; those in the other direction and all the diagonal braces were missing. The crew had taken the ties out the previous day to move material and clear the floor, and had then forgotten to put them back. The pre-pour checklist had been signed, but nobody had asked whether the ties were there.

In his interview the formwork carpenter said that before the pour, when he stepped on the deck above the prop row, the props had creaked. He had told nobody, because a creak was normal with new formwork material. Another worker described seeing the plates at the top of the props slip slightly sideways as the load came on. Both remembered these things only after the event, when asked.

The engineer looked at the load on the props. Concrete 20 cm thick weighs 0.20 × 25 = 5.0 kN/m². For the weight of the formwork itself and the workers and equipment on top he assumed 2.0 kN/m². The total of 7.0 kN/m² gave 7.0 × 1.5 × 1.5 = 15.75 kN per prop. At the discharge point, however, the pump was piling up the concrete; the heap had reached about 35 cm. There the load was 0.35 × 25 + 2.0 = 10.75 kN/m², which brought each prop to 24.2 kN, more than 50 percent above the normal figure.

He first thought of the prop as a compression member. Its equivalent cross-sectional area was π·(48² − 43²)/4 ≈ 357 mm², and under load it shortened: for 15.75 kN the shortening was 15,750 × 3,000/(200,000 × 357) = 0.66 mm. Such shortening cannot be seen and does not upset the level of the formwork. Yet the props had moved sideways by 40 mm, about sixty times the shortening. Shortening and buckling of a compression member are two different events, and the second leads to collapse long before the first matters.

For the load-carrying capacity he treated the prop as a pin-ended column. The prop was taken as an equivalent tube with an outside diameter of 48 mm and a wall thickness of 2.5 mm; its moment of inertia came out as I = π·(48⁴ − 43⁴)/64 ≈ 9.28·10⁴ mm⁴. Without ties the buckling length equalled the prop length, 3.0 m. Euler's formula gave a critical load of π²·200,000·9.28·10⁴/3,000² ≈ 20.3 kN. Real props are not straight and the load is never perfectly centred, so the engineer took the usable capacity as half the Euler value, to allow for imperfections and eccentricity: about 10.2 kN. Even outside the heap, the normal load of 15.75 kN was above this value; in the heap zone the load was more than twice as high. Perfect, straight props could have carried up to 20.3 kN. That is why the pour went well for two hours; once the heap load exceeded the Euler load of even a perfect prop, the row began to kick out sideways, and the bent props made it happen sooner.

Had horizontal ties been fitted at mid-height in both directions, the buckling length would have been 1.5 m and the slenderness about 93. At that slenderness Euler's formula no longer applies: its 81.4 kN is practically the squash load of the prop, about 84 kN. Allowing for imperfections and yielding together, the engineer took the capacity as about 40 kN, comfortably above even the 24.2 kN in the heap zone. Removing the ties had cut the capacity to roughly a quarter.

The missing diagonal braces had a separate effect. Braces keep a prop row from tipping over as a whole. Without them the props and the formwork behaved like a hinged frame under any horizontal push, and even the small horizontal forces from the swing of the pump hose and from workers walking about were enough to shift the rows sideways. Steel is a ductile material, but buckling starts as a sudden sideways movement before ductility can come into play; the props had bent before coming near their yield strength. The fresh concrete, for its part, had no strength yet to carry load, so everything rested on the props.

The bent props were measured separately. Of ten props pulled out and checked against a straightedge, two had a bow of more than 12 mm, twice the roughly 6 mm expected on the assumption of one five-hundredth of the length (L/500). These props had been used on other jobs and had come back to the depot already bent.

## Measures

The engineer and the site manager made several decisions. Damaged and bowed props were scrapped. For the rest of the pour the prop spacing was reduced to 1.2 m × 1.2 m, which lowered the load per prop to 7.0 × 1.44 = 10.1 kN. Horizontal ties at mid-height in both directions, and diagonal braces at regular intervals, were made mandatory. The pump operator was told to spread the concrete over a wide area rather than heap it, or to move the hose often; the heap was limited to 15 cm above the slab surface. An item, "Are the horizontal ties and braces in place?", was added to the pre-pour checklist, and it could be signed only by the person who had actually checked on site. During the pour an observer was assigned to watch below the formwork for any bowing of the props, with authority to stop the pump. The rest of the third-floor slab was completed without trouble.

The new arrangement was checked numerically as well. With a spacing of 1.2 m the normal load is 10.1 kN; with the heap at most 15 cm above the slab surface the worst load is (0.35 × 25 + 2.0) × 1.44 = 15.5 kN. With the ties, the buckling length is 1.5 m and the capacity assumed with imperfections is about 40 kN, so a prop's capacity is about four times the normal load and about two and a half times the worst load. In the old arrangement the same ratio was below 1.

The most lasting lesson of the event is that a prop looks like a simple rod but is in fact a buckling member. Keeping the buckling length short, having the ties in place and keeping the prop straight determine the load-carrying capacity; the figure in the calculation holds only if these are achieved on site. A tie that is drawn correctly in the calculation stays on paper until someone fits it on site.

Two weeks after the event, at the review meeting, the site manager said that it could not be put down to one person or one mistake. The ties had been removed in a single day, the checklist had not been gone through item by item, the pump had heaped the concrete, and bent props had left the depot. Any one of these links might not have been enough to cause the damage; all of them had come together that same morning.
