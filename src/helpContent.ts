/**
 * Represents one formatted help text fragment.
 */
export interface HelpTextFragment {
  href?: string;
  text: string;
  type: 'bold' | 'code' | 'link' | 'text';
}

/**
 * Represents one paragraph or list item made of formatted fragments.
 */
export type HelpRichText = HelpTextFragment[];

/**
 * Represents one help section shown in the Help view.
 */
export interface HelpSection {
  body?: HelpRichText[];
  /** The anchor other pages link to, such as `fonts` for `#/help#fonts`. */
  id: string;
  items?: HelpRichText[];
  title: string;
  titleLevel: 1 | 2 | 3 | 4;
}

/**
 * Creates a plain text fragment.
 */
function text(value: string): HelpTextFragment {
  return { text: value, type: 'text' };
}

/**
 * Creates a bold text fragment.
 */
function bold(value: string): HelpTextFragment {
  return { text: value, type: 'bold' };
}

/**
 * Creates an inline code fragment.
 */
function code(value: string): HelpTextFragment {
  return { text: value, type: 'code' };
}

/**
 * Creates an inline link fragment.
 */
function link(label: string, href: string): HelpTextFragment {
  return { href, text: label, type: 'link' };
}

/**
 * Stores the content of the Help page, in reading order.
 */
export const HELP_SECTIONS: HelpSection[] = [
  {
    id: 'input-file-format',
    title: 'Input File Format',
    titleLevel: 2,
    body: [
      [text('Melbourne reads an Excel spreadsheet (.xlsx) with a specific structure.')],
      [
        text('The first row is the header row and is '),
        bold('required'),
        text('. The first six (or seven) columns must be present in the workbook, followed by one column per voter.'),
      ],
    ],
    items: [
      [
        bold('Draw'),
        text(
          ': Helper column for draw or placing values. Melbourne does not read these values, but the column must still be present.',
        ),
      ],
      [bold('Entry User/Country'), text(': User, country, or other entry owner.')],
      [
        bold('Flag Details'),
        text(': Flag reference for the entry. This can be left blank if you are not using flags.'),
      ],
      [bold('Entry Artist'), text(': Entry artist.')],
      [bold('Entry Song'), text(': Song title.')],
      [
        bold('Entry Points'),
        text(
          ': Helper column for total points. Melbourne does not read these values, but the column must still be present.',
        ),
      ],
      [
        bold('Count'),
        text(
          ': Helper column for the number of voters who voted for each entry. This column is optional. Melbourne guesses whether your sheet has one, and you can correct the guess on the Review step.',
        ),
      ],
      [
        bold('Voters/Votes'),
        text(
          ': One voter column per voter, with the voter name in the header row and the awarded points in the matching entry row.',
        ),
      ],
    ],
  },
  {
    id: 'notes',
    title: 'Notes',
    titleLevel: 3,
    items: [
      [
        text('To disqualify an entry, write '),
        code('DQ'),
        text(
          ' in the relevant voter cell. The disqualified entry is then sorted after the other entries from that voter onwards. If any voter disqualifies an entry, the Review step lets you choose where that voter appears in the voting order.',
        ),
      ],
      [text('Even helper columns that are not read must still be present in the sheet.')],
      [
        text(
          'Avoid leaving extra content in rows after the final entry, since that can be misread as another contest entry.',
        ),
      ],
      [text('You can view a sample contest file here: '), link('1988.xlsx', '1988.xlsx'), text('.')],
    ],
  },
  {
    id: 'flags',
    title: 'Flags',
    titleLevel: 2,
    body: [
      [
        text('Melbourne includes three bundled flag sets: '),
        code('ISC'),
        text(', '),
        code('World'),
        text(', and '),
        code('Rect'),
        text('. Reference a flag in the contest file as '),
        code('<flag set>/<flag file name>'),
        text(', such as '),
        code('ISC/Kaledonii.png'),
        text(' or '),
        code('World/ee.png'),
        text('. The Flags page lists every bundled flag with its reference.'),
      ],
    ],
    items: [
      [bold('ISC'), text(': flags for Internatia Song Contest countries.')],
      [
        bold('World'),
        text(': square real-world country flags, named with lowercase two-letter ISO codes where applicable.'),
      ],
      [
        bold('Rect'),
        text(
          ': rectangular real-world country flags, also named with lowercase two-letter ISO codes where applicable.',
        ),
      ],
      [
        bold('Custom'),
        text(
          ': your own flag images. Choose the files in Custom Flag Files on the Design step, then reference them as ',
        ),
        code('Custom/<flag file name>'),
        text(', such as '),
        code('Custom/A.png'),
        text('. Every custom flag that the contest file references must be chosen.'),
      ],
    ],
  },
  {
    id: 'fonts',
    title: 'Fonts',
    titleLevel: 2,
    body: [
      [
        text('Scoreboards use Zilla Slab for both text and points. To use your own, choose a '),
        code('.ttf'),
        text(' or '),
        code('.otf'),
        text(
          ' file for the Base Font (text), the Points Font, or both on the Design step. Overriding only one is fine.',
        ),
      ],
    ],
  },
  {
    id: 'making-scoreboards',
    title: 'Making Scoreboards',
    titleLevel: 2,
    body: [[text('Melbourne walks you through four steps. Everything runs in your browser; nothing is uploaded.')]],
    items: [
      [
        bold('Upload'),
        text(': choose your contest spreadsheet. Any problems with the file are listed so you can fix them.'),
      ],
      [
        bold('Review'),
        text(
          ': check the results and votes, confirm whether the sheet has a Count column, and pick the voting order: file order, shuffled, or suspense (which can settle the winner before the last voter).',
        ),
      ],
      [
        bold('Design'),
        text(
          ': enter the contest title (required), pick the colors, choose whether to show flags and borders, and add custom flags or fonts. A live preview shows the result, and any flag problems must be fixed before you can continue.',
        ),
      ],
      [
        bold('Generate'),
        text(
          ': create one image per voter. Images appear as they finish and can be downloaded one by one, or all together as a ZIP. Generation usually takes a few seconds.',
        ),
      ],
      [text('Your choices are not saved between visits, so keep your spreadsheet and any custom files handy.')],
    ],
  },
];
