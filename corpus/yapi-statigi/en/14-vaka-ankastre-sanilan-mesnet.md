---
dal: yapi-statigi
tur: vaka
baslik: A column base mistaken for fixed
dil: en
kaynak: 14-vaka-ankastre-sanilan-mesnet.md
---

# A column base mistaken for fixed

A design office was designing steel portal frames for a semi-open storage building in a district town. Each frame had a span of 12 m and a column height of 5 m, and the frames were spaced 6 m apart. Lightweight sandwich panels were planned for the roof cover, so the roof load was small and the snow load was the governing one. The beams and columns were welded I-sections: the moment of inertia of the beam was 48,000 cm⁴ and that of the column 24,000 cm⁴. The load from the roof and self-weight, at design level, was applied to the beam of one frame as 20 kN/m. An engineer who had recently joined the office had built the model, run the program and put the outputs in the project folder. The office had a rule: before signing, the senior engineer did a hand check of the solution for every new type of frame.

## The hand check

On Friday afternoon the senior engineer opened the folder. The first thing to look at was the numbers the program gave: 191 kN·m at the middle of the beam, 169 kN·m at the column–beam corner, 84 kN·m of moment at the column base, and a horizontal reaction of 50.5 kN at the base. Then came the detail drawing of the frame. At the column base there was a thin base plate with two anchor bolts close to the middle of the plate. The detail had been drawn with the base meant as a hinge: the two bolts were 0.20 m apart, and with so short a lever arm they could not carry a moment.

The senior engineer wrote a note on the calculation sheet reminding themselves that the frame was statically indeterminate, and started a solution of their own. A portal frame with hinged bases is indeterminate to the first degree: the unknown is the horizontal thrust H, and the compatibility condition is that the column bases do not move apart. The stiffness ratio of beam to column came out as k = (48,000/24,000)·(5/12) = 0.833. For a frame with hinged bases under a uniform load,

H = q·L²/(4·h·(2·k + 3)) = 20·144/(4·5·4.667) = 30.9 kN

and the knee moment was H·h = 30.9·5 = 154.3 kN·m. Subtracting the knee moment from the simple-beam moment q·L²/8 = 360 kN·m gave a midspan moment of 205.7 kN·m.

The program's result and the hand calculation did not agree: 191 against 206 at midspan, 169 against 154 at the corner. The knee moment was larger in the program and the midspan moment smaller. The most striking difference was the base moment: zero by hand, 84 kN·m in the program. At first the senior engineer doubted their own formula, so they applied the formula for fixed bases to the same frame as well: H = 20·144/(4·5·2.833) = 50.8 kN, and a base moment of q·L²/(12·(k + 2)) = 84.7 kN·m. These numbers were almost identical to the program's 50.5 kN and 84 kN·m. The program had taken the bases as fixed.

There was one more side to this check. For the same frame two bounds are known: the span moment is q·L²/8 = 360 kN·m in a beam hinged at both ends and q·L²/24 = 120 kN·m in a beam completely fixed at both ends, and the true value for the frame has to lie between the two. Both the program's 191 kN·m and the 206 kN·m found by hand were inside this range. So this rough check could not have caught the error; what caught it was reading the detail and finding the horizontal thrust by hand.

## What had happened

The senior engineer called in the junior colleague, and they opened the model together. In the support definitions they saw that all three degrees of freedom at the column bases, horizontal and vertical translation and rotation, were restrained. The junior engineer had not chosen this on purpose: in the model template the supports came as fixed by default, and they had not changed it because the column was "connected to the foundation". They had not looked at the detail drawing, which another engineer had prepared.

At first the junior engineer argued that the results were right: the program's outputs were consistent in themselves, and the sum of the support reactions equalled the load. The senior engineer accepted that. The problem was not that the calculation was inconsistent but that the model did not match the real structure.

The engineer who had prepared the foundation drawing had also used the reactions of the fixed model. A moment of 84 kN·m at the base, together with a vertical reaction of 120 kN, meant an eccentricity of about 0.70 m. In a foundation 2 m wide, this would make the contact pressure fall to zero at one edge, and the foundation would tend to lift. The engineer was already thinking of enlarging the foundation. If the bases were hinged, no moment would arrive at all, and the foundation would only have to carry the vertical force and a horizontal force of 30.9 kN. The wrong model would have enlarged the foundation for nothing, and it would also have had the column base designed for a moment that does not exist.

The difference was in the support: because the fixed base in the program also restrained rotation, it loaded the column base with a moment of 84 kN·m. To carry this moment with two bolts 0.20 m apart, the bolt on the tension side would have had to take about 84.7/0.20 ≈ 424 kN, and the detail could not have survived that. Worse, the fixed assumption had made the system indeterminate to the third degree, while the real system was indeterminate to the first degree. According to the program there were more restraints, and the frame behaved more stiffly.

## How the results changed

The engineers released the rotational degrees of freedom at the bases and ran the solution again. The program's new results matched the hand calculation: horizontal reaction 30.8 kN, knee moment 154.1 kN·m, midspan moment 205.9 kN·m, base moment zero. The midspan moment had gone up by 8 per cent, and the profile, chosen tightly for the first model, could not carry it. Under service loads the midspan deflection had risen from about 16.7 mm to 18.6 mm, still within the office's own limit of span/500 = 24 mm. The beam was moved up one section size for strength.

They also ran a test of the lateral stiffness. With a horizontal load of 10 kN at the corner, the horizontal displacement of the corner was 1.6 mm in the fixed model and 6.6 mm in the correct one. The stiffness, that is, the force needed per unit of displacement, had dropped to about a quarter. How far the tops of the columns would sway in the wind had been calculated four times too small in the first model. The axial force in the columns, on the other hand, stayed the same in both models: each column carried the vertical reaction of 120 kN as axial compression, and only the bending side had changed. For the columns themselves, the base moment coming out as zero made life easier: the column section would carry a smaller moment, and the foundation could be designed without a moment.

## Afterwards

The wrong choice of support type could not have been noticed by looking at the equilibrium equations. In both models the vertical reactions were 120 kN, the horizontal reactions were equal at the two columns, and the load total matched the support total. Equilibrium was satisfied in both models; only the compatibility condition, that is, whether rotation at the base was free, made the difference. What found the error was the values of H and moment that the senior engineer had calculated by hand.

That week the office added a rule: support types in a model would be marked one by one and matched to the detail drawing, without trusting the default, and a line saying "support type taken from detail" would be written in the check note. The senior engineer also started writing the difference between the hand calculation and the program, as a percentage, in the corner of every printout they signed. If a difference exceeded ten per cent, the file was reopened.

The junior engineer, on their own, made it a habit that same week to work out the hand solution on paper and compare it with the program. On the next project the support types were taken from the detail, and at the first run the difference between hand and program stayed below two per cent. The fabrication of the storage frames went ahead, with the two-bolt column base detail, without any change; only the beam profile and the calculation file had changed. A separate assumption note was added to the appendix of the calculation report for the column bases: the bases are taken as hinged, the connection detail is the base plate and two bolts in the drawing, and any change to the drawing requires the model to be run again.
