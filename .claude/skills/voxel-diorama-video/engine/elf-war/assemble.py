# index.html = the Small Worlds engine + a narration line under the title + story.js + the page shell
src = open('../small-worlds/index.html').read().split('\n')
head = '\n'.join(src[:646])
shell = '\n'.join(src[2080:])
head = head.replace('<title>Small Worlds</title>', '<title>The River Between</title>')
head = head.replace('aria-label="Five isometric pixel dioramas, each a ten second time-lapse. Space pauses, left and right change scene, drag the slider to scrub."',
                    'aria-label="The River Between: six isometric pixel dioramas telling the story of an elf kingdom and a human village at war and at peace. Space pauses, left and right change chapter, drag the slider to scrub."')
anchor = "  drawText(out, ow, oh, title, tx0, ty0, fs, rgb(...titleC));\n"
assert anchor in head
head = head.replace(anchor, anchor + """  // the narration: one line under the title, changing as the chapter unfolds
  const cap = scene.caption ? scene.caption(q) : '';
  if (cap) {
    const cx0 = (ow - textWidth(cap, fs)) / 2, cy0 = ty0 + 12 * k;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) drawText(out, ow, oh, cap, cx0 + a * fs, cy0 + b * fs, fs, rgb(...haloC));
    drawText(out, ow, oh, cap, cx0, cy0, fs, rgb(...titleC));
  }
""")
shell = shell.replace("/^Digit[1-5]$/", "/^Digit[1-6]$/")
open('index.html', 'w').write(head + '\n' + open('story.js').read() + '\n' + shell)
print('ok', len(head.split('\n')), len(shell.split('\n')))
