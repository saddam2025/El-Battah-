# Character integration status

Phase 4 playback and camera coordination are implemented behind an approved-asset gate. The checked-in manifest is pending. The world preview remains usable while the character is unavailable.

## Extraction review

The isolated PyTorch import failed with Windows Application Control blocking the DLL. A local block-matching, motion-compensated matte experiment produced 40 review frames. The review shows visible edge fringes, imperfect whisker detail and floor pixels between the paws. It is not approved for production. No test frames are referenced by the website.

Review images and the sample-only script are in analysis/phase4. The script requires --test. No source footage or original frame files were changed.

## Approved asset contract

After obtaining and reviewing a suitable temporally consistent matte, place 238 transparent, same-sized frames under public/character. Preserve a fixed source crop and origin across frames, without independently centering or resizing them. Replace the pending manifest with an object containing status "approved", integer width and height, and frames containing 238 absolute paths starting with /character/ in decoded source order. The canvas draws each frame at the same scale.

Review edges on light and dark backgrounds and check consecutive frames at playback speed before marking assets approved. Preserve a separate ground shadow. The current extraction experiment does not satisfy that review.

## Playback

FramePlayer uses a bounded decoded-image cache and a short lookahead. It supports speed, pause, resume, seek and completion callbacks. Source timestamps are recorded in sourceTiming.json. Travel maps the existing source ranges to camera progress. Stops hold the last available travel frame. The temporary Continue control represents completion of the future tree interaction.

The invitation plays the recorded paw gesture, then presents a separate hand control. Activating it plays the recorded turn and starts camera travel. Reduced-motion mode skips footage motion and camera travel. No memory cards are implemented.
