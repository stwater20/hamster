"""Small palette icons shared by title navigation and mode buttons."""
PALETTE = {
    'k': '#301e25', 'b': '#743934', 'o': '#e87c32', 'y': '#ffc74c', 'p': '#fff6bf',
    'w': '#fffaf0', 'a': '#e24840', 'd': '#a22539', 'r': '#ff8978', 'u': '#7ab9da',
    'g': '#5e8a41', 'l': '#b9de65', 't': '#21433b', 's': '#695568', 'v': '#443340',
}
ICONS = {
    'hamster': [
        '................','..kkk......kkk..','.kyyyk.kk.kyyyk.','.krrkyyooyykrrk.',
        '.kooyyyoyyyyook.', '..kyppyyyyppyk..','..kyyyyyyyyyyk..','.kyykwyyyykwyyk.',
        '.kwkkkyyyykkkwk.','kwwwkbwwwwbkwwwk','kwrrwwwbbwwwrrwk','kwwwwwkwwkwwwwwk',
        '.kbwwwwwwwwwwbk.','..kkbwwwwwwbkk..','....kkkkkkkk....','................'],
    'star': [
        '.......kk.......','......kyyk......','......kpyk......','.....kppyyk.....',
        '.....kpyyyk.....','.kkkkpypyyykkkk.','kppppyyyyyyyyyyk','.kpyyyyyyyyyyok.',
        '..kpyyyyyyyyok..','...kpyyyyyyok...','...kyyyyyyyok...','..kpyyyyoyyyok..',
        '..kyyookkooyok..','..kyokk..kkook..','..kkk......kkk..','................'],
    'heart': [
        '................','................','..kkkk....kkkk..','.krrrak..krrrak.',
        'krwwraakkraaaaak','krwraaaaaaaaaaak','kraaaaaaaaaaaaak','kaaaaaaaaaaaaadk',
        '.kaaaaaaaaaaadk.','..kaaaaaaaaadk..','...kaaaaaaadk...','....kaaaaadk....',
        '.....kaaadk.....','......kadk......','.......kk.......','................'],
    'movie': [
        '............kkk.','.........kkkwwk.','......kkkwwkkkwk','...kkkwwkkkwwkkk',
        'kkkwwkkkwwkkk...','kwwkkkwwkkk.....','kkkkkkkkkkkkkkkk','kwwkkkwwkkkwwwkk',
        'kkkkkkkkkkkkkkkk','kssssssssssssssk','kvvvvvvwvvvvvvvk','kvvvvvvwwwvvvvvk',
        'kvvvvvvwvvvvvvvk','kvvvvvvvvvvvvvvk','kssssssssssssssk','kkkkkkkkkkkkkkkk'],
    'book': [
        '................','....kkkkkkkkkk..','...kpppppppppk..','..kwwwwaaaaawk..',
        '..kkkkkaaarakk..','..kybooyyyoyok..','..kpbboooooobk..','..kpbopppppobk..',
        '..kybooooooobk..','..kybopppooobk..','..kybooooooobk..','..kybooooooobk..',
        '..kobbbbbbbbbk..','...kkkkkkkkkkk..','................','................'],
    'leaf': [
        '................','.............kk.','..........kkklk.','........kkplllk.',
        '......kkppllllk.','.....kpppllllgk.','....kppllllglgk.','...kpllllglgggk.',
        '...kplllglgggk..','...klllgllgggk..','...kllgllgggk...','...kggggggkk....',
        '...kgkkkkk......','..kgk...........','.kkk............','................'],
    'moon': [
        '.....kkkkk......','...kkppyk.......','..kppyyk........','.kppyyk.....p...',
        '.kpyyk.....pyp..','kppyyk......p...','kpyyyk..........','kpyyyk..........',
        'kyyyoyk.........','kyyyyoyk.......k','.kyyyyoykk...kyk','.koyyyyyyykkkyok',
        '..koyyyyyyyyook.','...kkooyyyookk..','.....kkkkkkk....','................'],
}

def icon(name):
    paths = {}
    for y, row in enumerate(ICONS[name]):
        for x, key in enumerate(row):
            if key != '.':
                paths.setdefault(key, []).append(f'M{x} {y}h1v1h-1z')
    body = ''.join(f'<path fill="{PALETTE[key]}" d="{"".join(d)}"/>' for key, d in paths.items())
    return f'<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">{body}</svg>'
