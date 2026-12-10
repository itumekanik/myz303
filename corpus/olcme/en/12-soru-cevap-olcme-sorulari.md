---
dal: olcme
tur: soru-cevap
baslik: Student Questions: The Level, Misclosure, North and Two-Face Measurement
dil: en
kaynak: 12-soru-cevap-olcme-sorulari.md
---

# Student Questions: The Level, Misclosure, North and Two-Face Measurement

**Student:** Professor, with RTK we get coordinates to two centimetres, and GNSS works everywhere with its satellites. Why do we still use the level and the staff when we have GNSS?

**Instructor:** Because the two centimetres applies to horizontal position. In height, GNSS comes out about twice as poor, and that alone would be reason enough. But the real issue is something else. The height a GNSS receiver gives is measured from an ellipsoid, a smooth surface that fits the Earth well. Our elevations, on the other hand, are counted from mean sea level, that is, from the geoid, which is defined by the gravity field. In this country the two surfaces lie tens of metres apart, and the gap changes slowly from place to place. You can compute the difference with a geoid model and subtract it, but the model has its own error, and that is on the order of centimetres. If you want the height difference between two corners of a slab to the millimetre, the difference between two readings on a level and a staff is still far better. It is also fast and cheap, and it works where satellites cannot be seen: inside buildings, under trees, in tunnels.

**Student:** So GNSS heights are never used?

**Instructor:** They are, depending on the job. If you want the rough slope of a site, or contours over a large area to within a few centimetres, RTK heights are enough. When I am setting the excavation bottom level or marking the top of a column starter bar, I do not trust them. There it is the level.

**Student:** Why does the misclosure in levelling never come out as zero? I measured very carefully and still got 6 mm.

**Instructor:** Because care makes the error smaller; it does not remove it. At every staff reading you estimate the millimetre by eye, the bubble does not sit exactly in the middle every time, the air shimmers a little. None of this is done on purpose, and the signs are random: +1 mm in one setup, −2 mm in the next. After twenty setups the total is not zero; a few millimetres are left. Do not call 6 mm bad right away. First compare it with the limit for the length of the line.

There is another way to look at a misclosure: its size tells you where to look. A few millimetres means random errors. A few centimetres means you may have written a reading wrong. If it comes out as exactly 1.000 m or 0.100 m, a metre or a decimetre was dropped in one reading. The opposite is also true: a single line closing exactly to zero can happen by chance; but if every line always closes to zero, do not celebrate. Either errors are cancelling or numbers are being made to fit. A misclosure that is always perfect is a reason for suspicion.

**Student:** Which north is used on a map? My compass points somewhere else.

**Instructor:** On a map and in coordinate computation we use grid north, the direction of the X axis of the coordinate system. There are three norths. The first is true north, the direction in which a meridian runs toward the pole. The second is grid north. In a projection the meridians are not parallel lines on the plane, so the X axis coincides with true north only along the central meridian of the zone. Toward the edge of the zone a difference of about one degree opens up between the two; it is called meridian convergence. The third is magnetic north, the direction the compass shows. In this country it deviates from true north by a few degrees, it drifts over the years, and nearby steel, cables and cars disturb the needle. Our bearings are always relative to grid north. Use the compass for finding a rough direction; do not rely on it for setting out or for a traverse. On a site one north is chosen and never changed afterwards: in a local system the X axis is often taken parallel to the long side of the building or to the road, and in the national system it is grid north by definition. If this choice is written on a corner of the plan with an arrow and a note, a crew arriving later will not misread the direction.

**Student:** Why do we need to measure angles in two faces with a theodolite? Would one reading not do?

**Instructor:** No, because the result would carry the instrument's adjustment error. The line of sight of the telescope may not be exactly perpendicular to the horizontal axis. That deviation is called collimation error. Say it is 0.0020 gon. When you sight a target in the first face, the error shifts the reading in one direction; when you flip the telescope and sight again in the second face, the same deviation shifts it the other way. Suppose the true direction is 52.3160 gon: in the first face you read 52.3140, in the second 252.3180. Subtract 200 from the second and 52.3180 remains; the mean (52.3140 + 52.3180)/2 = 52.3160 is the true value. The 0.0040 gon difference between the two faces is twice the error, and it tells you how far out of adjustment the instrument is. Tilt of the horizontal axis and the index error of the vertical circle also vanish in the mean by the same logic. Only vertical-axis tilt is not removed by observing on both faces; you have to deal with it by levelling the instrument carefully. Changing faces tells you the instrument's adjustment error for free.

**Student:** In a traverse we distribute the misclosure in proportion to the side length. Could we not distribute it equally over all sides?

**Instructor:** You could; the computation does not break, and the closure is still forced to zero. But distributing it in proportion to the length is more plausible. A long side gives more opportunity for error: the tape or the prism pole moves more, the light travels further, the atmospheric difference accumulates more. So expecting a larger error in a long side is reasonable. It is an assumption, not an exact rule. Adjustment software today gives every measurement a weight according to its own accuracy and solves by least squares. For hand computation, distributing by length is simple and defensible. And do not forget the order: angles first, then bearings, coordinates last. Measuring angles and sides with similar precision also makes sense for this reason: if one of the two is much worse, the true source of the error stays where it is, whichever side you write the correction on.

**Student:** Professor, in setting out I got the coordinates right but the elevation came out wrong. How does that happen?

**Instructor:** Because coordinates and elevation do not come from the same measurement; their sources of error are separate. The total station finds the horizontal position from the angle and the distance. The elevation depends on the zenith angle, the instrument height and the prism height: Δh = S·cos z + i − t. If you change the prism pole from 1.800 m to 1.500 m and forget to enter the new value into the instrument, the coordinates stay right but all the elevations shift by 30 cm. Entering the instrument height wrongly has the same effect. Elevation is also sensitive to the zenith angle; that error grows with distance and affects the horizontal position far less. So it is a good habit to check an elevation given by the instrument against a benchmark or with a level.

**Student:** I measured twice and got the same result both times. Do I still need a separate check?

**Instructor:** You do, because two measurements made the same way make the same systematic error twice. That the two results agree shows precision, not accuracy. A real check comes by a different route: another instrument station, another instrument, or another method. If you measured a length with the distance meter, look at it with the tape too; if you found an elevation with the level, reach it from another benchmark as well. If the two agree, they really agree.
