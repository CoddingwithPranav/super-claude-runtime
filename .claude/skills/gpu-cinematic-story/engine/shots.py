"""Version A shot list: one photoreal still per shot (RealVisXL V5 Lightning on the RTX 3050),
later animated with depth-parallax camera moves. Times are local to each chapter."""

ARJUN = "bearded young Indian man, green rain jacket"
GHOST = "faceless ghost, head bowed, face fully hidden behind long wet black hair, white sari"
STYLE = "horror movie still, cinematic, dark teal and amber grade, fog, film grain"
NIGHT = "night, dark rainforest"

SHOTS = [
    ("hook", 0.0, 4.6, f"{NIGHT}, close-up of a terrified {ARJUN} lit by flashlight, a dark silhouette of a ghost in white far behind him in fog", "push"),
    ("hook", 4.6, 4.4, f"{NIGHT}, jungle path between giant trees, far away a pale figure in white, moonlight, wide shot", "push"),
    ("lost", 0.0, 4.6, "aerial view, misty rainforest mountains at sunset, orange sky, fog in valleys, Western Ghats", "drift"),
    ("lost", 4.6, 4.4, f"dusk, {ARJUN} from behind walking alone on a muddy jungle trail, holding a phone, huge trees", "push"),
    ("lost", 9.0, 4.1, "dusk jungle, hand holding a smartphone with a black dead screen, low battery, close-up", "push"),
    ("appears", 0.0, 4.8, f"{NIGHT}, a flashlight beam cutting through thick fog between ferns and vines, eerie", "pan_r"),
    ("appears", 4.8, 4.4, "night, human footprints in wet mud lit by a flashlight, eerie, close-up of the ground", "sink"),
    ("appears", 9.2, 4.8, f"{NIGHT}, {GHOST} standing still between giant tree trunks far away in fog", "push"),
    ("chase", 0.0, 3.4, f"{NIGHT}, {ARJUN} running through the jungle, motion blur, flashlight swinging", "push"),
    ("chase", 3.4, 3.4, f"{NIGHT}, {GHOST} floating through the dark jungle, hair and sari flowing", "pull"),
    ("chase", 6.8, 3.4, f"{NIGHT}, {ARJUN} looking back over his shoulder in terror, sweat, flashlight flare, close-up", "push"),
    ("chase", 10.2, 3.46, f"{NIGHT}, tangled tree roots on a muddy jungle floor, running feet, motion blur, low angle", "pan_l"),
    ("river", 0.0, 4.8, f"{NIGHT}, fast flowing jungle river under full moon, rocks, mist on the water", "drift"),
    ("river", 4.8, 4.6, f"{NIGHT}, {ARJUN} wading waist deep across a moonlit river, splashing, holding a flashlight", "push"),
    ("river", 9.4, 4.6, f"{NIGHT}, {GHOST} standing at the edge of a riverbank, mist, moonlight on water", "push"),
    ("river", 14.0, 4.02, f"{NIGHT}, across a moonlit river a pale woman in white stands on the far bank, wide shot", "pull"),
    ("banyan", 0.0, 4.6, f"{NIGHT}, gigantic ancient banyan tree with hanging aerial roots like a cage, moonlight, fog", "rise"),
    ("banyan", 4.6, 4.4, f"{NIGHT}, {ARJUN} trapped against banyan tree roots, scared, flashlight on the ground", "push"),
    ("banyan", 9.0, 4.4, f"{NIGHT}, {GHOST} rising from fog right in front of the camera, arms reaching", "push"),
    ("banyan", 13.4, 4.2, "dark fog, a hand holding up an old iron key on a string, the key glowing orange, sparks, close-up", "push"),
    ("banyan", 17.6, 4.79, f"{NIGHT}, a ghostly white figure dissolving into swirling mist and glowing particles", "pull"),
    ("dawn", 0.0, 6.2, "sunrise, golden god rays through a misty rainforest canopy, birds flying, warm light", "rise"),
    ("dawn", 6.2, 6.26, f"sunrise, {ARJUN} from behind walking out of the jungle onto a country road, an old truck with headlights, golden mist", "push"),
    ("twist", 0.0, 9.0, "close-up of a digital camera screen showing a photo of a misty road and a ghostly figure in white with long black hair standing in the photo", "push"),
    ("twist", 9.0, 8.33, f"sunrise, misty country road, {GHOST} standing behind an old truck, staring at the camera", "push"),
]
NEG = "cartoon, illustration, painting, 3d render, deformed, extra fingers, bad hands, text, watermark, logo, blood, gore, child"
