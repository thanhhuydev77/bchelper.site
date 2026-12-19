/**
 * Default sample review bundle for the AL Task Review Studio.
 *
 * Shape (4 top-level keys, any subset can be imported):
 *  - task             → banner metadata
 *  - step1_business   → business flowchart (nodes / edges)
 *  - step1b_schema    → TableExtension / PageExtension cards
 *  - step2_4_5_flows  → sequence flows + function catalog (I/O + code flow graph)
 *
 * Never mutate these constants directly: use createDefaultBundle() to get a fresh copy.
 */

const TASK = {
  badge: 'Sample AL Task',
  meta: 'Codeunit 5763 · Table 7320 → 7322',
  title: 'Require Seal No. when posting Warehouse Shipment & copy to Posted Header',
}

const STEP1_BUSINESS = {
  title: 'Business Flow',
  subtitle: 'Confirm the operational goal before inspecting technical details',
  diagramType: 'Flowchart',
  nodes: [
    { id: 'start', type: 'start', label: 'Warehouse user clicks Post', sub: 'Warehouse Shipment' },
    { id: 'c1', type: 'decision', label: 'Seal check required?' },
    { id: 'c2', type: 'decision', label: 'Seal No. entered?' },
    { id: 'err', type: 'error', label: 'Error & Block Post', sub: '(Transaction rollback)' },
    { id: 'post', type: 'success', label: 'Post succeeded' },
    { id: 'saved', type: 'success', label: 'Save Seal No.', sub: 'Posted Header' },
  ],
  edges: [
    { from: 'start', to: 'c1' },
    { from: 'c1', to: 'post', label: 'No (skip check)', style: 'success', route: 'top' },
    { from: 'c1', to: 'c2', label: 'Yes' },
    { from: 'c2', to: 'err', label: 'Missing', style: 'error' },
    { from: 'c2', to: 'post', label: 'Yes', style: 'success' },
    { from: 'post', to: 'saved', style: 'success' },
  ],
}

const STEP1B_SCHEMA = {
  relations: 'Location (14) —(check flag)→ Whse. Shpt. Hdr (7320) —(copy Code[30])→ Posted Shpt. Hdr (7322)',
  checkNote: 'Matching type & length: Code[30]',
  items: [
    {
      id: 'location',
      title: 'Location',
      subtitle: 'Control setup',
      role: 'Setup',
      color: 'violet',
      table: {
        title: 'TableExt · Location (14)',
        badge: '+1 field',
        fields: [
          { name: 'Code', meta: 'PK · Code[10]', isNew: false },
          { name: 'Require Seal Check', meta: 'Boolean', isNew: true },
        ],
      },
      page: {
        title: 'PageExt · Location Card (5703)',
        badge: 'UI',
        group: 'Warehouse',
        changes: ['+ addlast(Warehouse): Require Seal Check'],
      },
    },
    {
      id: 'whse_shpt',
      title: 'Warehouse Shipment Header',
      subtitle: 'Source document (input)',
      role: 'Source',
      color: 'sky',
      table: {
        title: 'TableExt · Whse. Shpt. Hdr (7320)',
        badge: '+1 field',
        fields: [
          { name: 'No.', meta: 'PK · Code[20]', isNew: false },
          { name: 'Location Code', meta: 'FK → Table 14', isNew: false },
          { name: 'Seal No.', meta: 'Code[30]', isNew: true },
        ],
      },
      page: {
        title: 'PageExt · Whse. Shipment (7335)',
        badge: 'Editable',
        group: 'Shipping',
        changes: ['+ addafter("Shipping Agent"): Seal No.'],
      },
    },
    {
      id: 'posted_shpt',
      title: 'Posted Whse. Shipment Header',
      subtitle: 'Posted document (audit)',
      role: 'Posted',
      color: 'emerald',
      table: {
        title: 'TableExt · Posted Shpt. Hdr (7322)',
        badge: '+1 field',
        fields: [
          { name: 'No.', meta: 'PK · Code[20]', isNew: false },
          { name: 'Seal No.', meta: 'Code[30]', isNew: true },
        ],
      },
      page: {
        title: 'PageExt · Posted Whse. Shpt (7340)',
        badge: 'Read-only',
        group: 'Shipping',
        changes: ['+ Editable = false · Seal No.'],
      },
    },
  ],
}

const FLOWS = [
  {
    id: 'validate',
    tabLabel: 'Flow A · Validate Before Post',
    description: 'Ensure Seal No. is populated before Codeunit 5763 inserts the posted shipment header.',
    participants: [
      { id: 'page', name: 'Whse. Shipment', sub: 'Page 7335' },
      { id: 'cu5763', name: 'Whse.-Post Shipment', sub: 'Codeunit 5763' },
      { id: 'sub', name: 'WhseShpt EventSub', sub: 'Custom Codeunit' },
      { id: 'loc', name: 'Location', sub: 'Table 14' },
    ],
    messages: [
      {
        id: 'onBeforeInsertValidate',
        step: '1',
        from: 0,
        to: 1,
        label: 'Post (Ship / Ship & Invoice)',
        fnId: 'postTrigger',
        kind: 'event',
        note: 'Triggered from the Post action on the page.',
      },
      {
        id: 'subEventValidate',
        step: '2',
        from: 1,
        to: 2,
        label: 'OnBeforePostedWhseShptHeaderInsert',
        fnId: 'subEntryValidate',
        kind: 'event',
        note: 'Standard Microsoft event hook on CU 5763.',
      },
      {
        id: 'callValidateSeal',
        step: '3',
        from: 2,
        to: 2,
        label: 'ValidateSealNo(WhseShptHeader)',
        fnId: 'validateSealNo',
        kind: 'new',
        note: 'Blocks posting when empty and location enforces seal check.',
      },
      {
        id: 'callIsSealEnabled',
        step: '3.1',
        from: 2,
        to: 3,
        label: 'IsSealCheckEnabled(LocationCode)',
        fnId: 'isSealCheckEnabled',
        kind: 'helper',
        note: 'Reads location flag using SetLoadFields + Get().',
      },
    ],
  },
  {
    id: 'copy',
    tabLabel: 'Flow B · Copy to Posted Header',
    description: 'Copy Seal No. from Warehouse Shipment Header to Posted Whse. Shipment Header before Insert.',
    participants: [
      { id: 'cu5763', name: 'Whse.-Post Shipment', sub: 'Codeunit 5763' },
      { id: 'sub', name: 'WhseShpt EventSub', sub: 'Custom Codeunit' },
      { id: 'posted', name: 'Posted Whse. Shpt.', sub: 'Table 7322' },
    ],
    messages: [
      {
        id: 'subEventCopy',
        step: '1',
        from: 0,
        to: 1,
        label: 'OnBeforePostedWhseShptHeaderInsert',
        fnId: 'subEntryCopy',
        kind: 'event',
        note: 'Passes var PostedWhseShptHeader for field assignment.',
      },
      {
        id: 'callCopyFields',
        step: '2',
        from: 1,
        to: 2,
        label: 'CopyCustomFieldsToPosted(Src, var Dst)',
        fnId: 'copyCustomFields',
        kind: 'new',
        note: 'Assigns custom field only; no Modify/Insert call.',
      },
      {
        id: 'doInsert',
        step: '3',
        from: 0,
        to: 2,
        label: 'PostedWhseShptHeader.Insert(true)',
        fnId: 'postedInsert',
        kind: 'helper',
        note: 'Standard BC inserts the record inside the original transaction.',
      },
    ],
  },
]

const FUNCTIONS = {
  postTrigger: {
    name: 'PostActionOnPage()',
    purpose: 'Start Warehouse Shipment posting routine',
    object: 'Page 7335 · Warehouse Shipment',
    badge: 'Base App',
    kind: 'event',
    summary: 'The Post action on Warehouse Shipment invokes Codeunit 5763 ("Whse.-Post Shipment").',
    inputs: [
      { name: 'Rec', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Current open document' },
    ],
    outputs: [
      { name: 'Execution', type: 'Run CU 5763', note: 'Calls WhsePostShipment.Run(Rec)' },
    ],
    sideEffects: ['Starts standard BC posting transaction'],
    cfg: [
      { type: 'start', text: 'User clicks Post (Ship / Ship & Invoice)' },
      { type: 'process', text: 'Call WhsePostShipment.Run(Rec)', fnId: 'subEntryValidate' },
      { type: 'end', text: 'Control passes to Codeunit 5763' },
    ],
    alCode: '// Base Application - Page 7335\nWhsePostShipment.Run(Rec);',
  },
  subEntryValidate: {
    name: 'OnBeforePostedWhseShptHeaderInsert',
    purpose: 'Validate & copy fields before inserting Posted Header',
    object: 'Custom Codeunit · WhseShpt EventSub',
    badge: 'Event Subscriber',
    kind: 'event',
    summary: 'Entry point subscribed to the standard Codeunit 5763 event to run validation and field copy.',
    inputs: [
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Target record before Insert' },
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Read-only source record' },
    ],
    outputs: [
      { name: 'Error / Proceed', type: 'Void', note: 'Blocks posting if ValidateSealNo throws' },
    ],
    sideEffects: ['No Commit()', 'On Error, BC rolls back the entire transaction'],
    cfg: [
      { type: 'start', text: 'OnBeforePostedWhseShptHeaderInsert' },
      { type: 'process', text: 'ValidateSealNo(WhseShptHeader)', fnId: 'validateSealNo' },
      { type: 'process', text: 'CopyCustomFieldsToPosted(WhseShptHeader, PostedWhseShptHeader)', fnId: 'copyCustomFields' },
      { type: 'end', text: 'Return control to CU 5763 for Insert' },
    ],
    alCode: [
      '[EventSubscriber(ObjectType::Codeunit, Codeunit::"Whse.-Post Shipment", \'OnBeforePostedWhseShptHeaderInsert\', \'\', false, false)]',
      'local procedure HandleBeforePostedWhseShptHeaderInsert(',
      '    var PostedWhseShptHeader: Record "Posted Whse. Shipment Header";',
      '    WhseShptHeader: Record "Warehouse Shipment Header")',
      'begin',
      '    ValidateSealNo(WhseShptHeader);',
      '    CopyCustomFieldsToPosted(WhseShptHeader, PostedWhseShptHeader);',
      'end;',
    ].join('\n'),
  },
  subEntryCopy: {
    name: 'OnBeforePostedWhseShptHeaderInsert',
    purpose: 'Assign custom fields before Posted Header Insert',
    object: 'Custom Codeunit · WhseShpt EventSub',
    badge: 'Event Subscriber',
    kind: 'event',
    summary: 'Standard event raised right before Insert so custom fields are saved within the same transaction.',
    inputs: [
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Mutates custom fields in memory' },
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Read-only source' },
    ],
    outputs: [
      { name: 'PostedWhseShptHeader', type: 'var mutated', note: 'Seal No. populated before Insert' },
    ],
    sideEffects: ['Does not call Insert()/Modify() manually'],
    cfg: [
      { type: 'start', text: 'Receive var PostedWhseShptHeader from CU 5763' },
      { type: 'process', text: 'Call CopyCustomFieldsToPosted(...)', fnId: 'copyCustomFields' },
      { type: 'end', text: 'Return so CU 5763 executes Insert(true)' },
    ],
    alCode: 'CopyCustomFieldsToPosted(WhseShptHeader, PostedWhseShptHeader);',
  },
  validateSealNo: {
    name: 'ValidateSealNo',
    purpose: 'Block posting if Seal No. is required but missing',
    object: 'Custom Codeunit · WhseShpt EventSub',
    badge: 'New Procedure',
    kind: 'new',
    summary: 'Checks whether the location enforces seal tracking; if enabled, Seal No. must be non-empty.',
    inputs: [
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Passed by value to preserve filters/state' },
    ],
    outputs: [
      { name: 'Void / Error', type: 'Validation', note: 'Throws Error if Seal No. is blank' },
    ],
    sideEffects: ['No database writes', 'No Commit()'],
    cfg: [
      { type: 'start', text: 'Start ValidateSealNo(WhseShptHeader)' },
      {
        type: 'decision',
        text: 'Does location require seal check?',
        fnId: 'isSealCheckEnabled',
        noBranch: [
          { type: 'exit', text: 'Exit (skip check)' },
          { type: 'end', text: 'End' },
        ],
        yesBranch: [
          {
            type: 'decision',
            text: 'Is Seal No. empty?',
            yesBranch: [
              { type: 'error', text: 'Error / TestField("Seal No.")', fnId: 'stdTestField' },
              { type: 'end', text: 'Stop & Rollback' },
            ],
            noBranch: [
              { type: 'end', text: 'Valid' },
            ],
          },
        ],
      },
    ],
    alCode: [
      'local procedure ValidateSealNo(WhseShptHeader: Record "Warehouse Shipment Header")',
      'begin',
      '    if not IsSealCheckEnabled(WhseShptHeader."Location Code") then',
      '        exit;',
      '',
      '    WhseShptHeader.TestField("Seal No.");',
      'end;',
    ].join('\n'),
  },
  isSealCheckEnabled: {
    name: 'IsSealCheckEnabled',
    purpose: 'Check if location enables seal tracking',
    object: 'Custom Codeunit · Setup Helper',
    badge: 'Existing Helper',
    kind: 'helper',
    summary: 'Reusable helper loading only a single boolean column from Location for minimal SQL overhead.',
    inputs: [
      { name: 'LocationCode', type: 'Code[10]', isVar: false, note: 'Location code from shipment header' },
    ],
    outputs: [
      { name: 'Return', type: 'Boolean', note: 'true when Require Seal Check is enabled' },
    ],
    sideEffects: ['Reads Table 14 (Location) using SetLoadFields'],
    cfg: [
      { type: 'start', text: 'Start IsSealCheckEnabled(LocationCode)' },
      {
        type: 'decision',
        text: 'Is Location Code empty?',
        yesBranch: [
          { type: 'exit', text: 'exit(false)' },
          { type: 'end', text: 'Return false' },
        ],
        noBranch: [
          { type: 'process', text: 'Location.SetLoadFields("Require Seal Check")', fnId: 'stdSetLoadFields' },
          {
            type: 'decision',
            text: 'Location found by PK?',
            fnId: 'stdRecordGet',
            yesBranch: [
              { type: 'exit', text: 'exit(Require Seal Check)' },
              { type: 'end', text: 'Return flag' },
            ],
            noBranch: [
              { type: 'exit', text: 'exit(false)' },
              { type: 'end', text: 'Return false' },
            ],
          },
        ],
      },
    ],
    alCode: [
      'procedure IsSealCheckEnabled(LocationCode: Code[10]): Boolean',
      'var',
      '    Location: Record Location;',
      'begin',
      '    if LocationCode = \'\' then',
      '        exit(false);',
      '',
      '    Location.SetLoadFields("Require Seal Check");',
      '    if Location.Get(LocationCode) then',
      '        exit(Location."Require Seal Check");',
      '',
      '    exit(false);',
      'end;',
    ].join('\n'),
  },
  copyCustomFields: {
    name: 'CopyCustomFieldsToPosted',
    purpose: 'Copy Seal No. to Posted Header',
    object: 'Custom Codeunit · WhseShpt EventSub',
    badge: 'New Procedure',
    kind: 'new',
    summary: 'Copies Seal No. from source header to posted target header right before Insert.',
    inputs: [
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Source record (read-only)' },
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Target record (mutated)' },
    ],
    outputs: [
      { name: 'PostedWhseShptHeader."Seal No."', type: 'Code[30]', note: 'Assigned from source' },
    ],
    sideEffects: ['In-memory var assignment — NO Modify()/Insert()'],
    cfg: [
      { type: 'start', text: 'Start CopyCustomFieldsToPosted(Src, var Dst)' },
      { type: 'process', text: 'Dst."Seal No." := Src."Seal No."' },
      { type: 'end', text: 'Done (awaiting CU 5763 Insert)' },
    ],
    alCode: [
      'local procedure CopyCustomFieldsToPosted(',
      '    WhseShptHeader: Record "Warehouse Shipment Header";',
      '    var PostedWhseShptHeader: Record "Posted Whse. Shipment Header")',
      'begin',
      '    PostedWhseShptHeader."Seal No." := WhseShptHeader."Seal No.";',
      'end;',
    ].join('\n'),
  },
  postedInsert: {
    name: 'PostedWhseShptHeader.Insert(true)',
    purpose: 'Save posted document to database',
    object: 'Codeunit 5763 → Table 7322',
    badge: 'Base App',
    kind: 'helper',
    summary: 'Microsoft Base Application inserts the Posted Whse. Shipment Header row.',
    inputs: [
      { name: 'RunTrigger', type: 'Boolean (true)', isVar: false, note: 'Executes standard OnInsert trigger' },
    ],
    outputs: [
      { name: 'DB Record', type: 'Inserted Row', note: 'Stores standard + custom fields' },
    ],
    sideEffects: ['Writes to Table 7322 inside posting transaction'],
    cfg: [
      { type: 'start', text: 'Receive PostedWhseShptHeader with Seal No.' },
      { type: 'process', text: 'Execute Insert(true) in transaction', fnId: 'stdOnInsertTrigger' },
      { type: 'end', text: 'Posted Header saved' },
    ],
    alCode: [
      '// Base Application - Codeunit 5763',
      'OnBeforePostedWhseShptHeaderInsert(PostedWhseShptHeader, WhseShptHeader);',
      'PostedWhseShptHeader.Insert(true);',
    ].join('\n'),
  },
  stdTestField: {
    name: 'Record.TestField("Seal No.")',
    purpose: 'Throw standard error if Seal No. is blank',
    object: 'AL Built-in Method · System',
    badge: 'AL Built-in',
    kind: 'std',
    summary: 'Built-in AL assertion: verifies the field is non-empty/non-zero; otherwise throws a runtime Error and rolls back.',
    inputs: [
      { name: 'Field', type: 'Code[30] ("Seal No.")', isVar: false, note: 'Field on Warehouse Shipment Header' },
    ],
    outputs: [
      { name: 'Void / Error', type: 'Assertion', note: 'Throws standard error if blank' },
    ],
    sideEffects: ['Rolls back active posting transaction on failure'],
    cfg: [
      { type: 'start', text: 'TestField("Seal No.")' },
      {
        type: 'decision',
        text: 'Is value blank?',
        yesBranch: [
          { type: 'error', text: 'Runtime Error & Rollback' },
          { type: 'end', text: 'Stop' },
        ],
        noBranch: [
          { type: 'end', text: 'Valid' },
        ],
      },
    ],
    alCode: '// AL Built-in\nWhseShptHeader.TestField("Seal No.");',
  },
  stdSetLoadFields: {
    name: 'Location.SetLoadFields(...)',
    purpose: 'Load only Require Seal Check from SQL',
    object: 'AL Built-in Method · System',
    badge: 'AL Built-in',
    kind: 'std',
    summary: 'Optimizes the SQL SELECT statement to fetch only "Require Seal Check" instead of all columns.',
    inputs: [
      { name: 'FieldList', type: '"Require Seal Check"', isVar: false, note: 'Minimal column list' },
    ],
    outputs: [
      { name: 'Query Hint', type: 'Void', note: 'Applied to the next Get/Find call' },
    ],
    sideEffects: ['No immediate DB query; hints next read'],
    cfg: [
      { type: 'start', text: 'SetLoadFields("Require Seal Check")' },
      { type: 'process', text: 'Mark minimal column list' },
      { type: 'end', text: 'Ready for Location.Get()' },
    ],
    alCode: '// AL Built-in\nLocation.SetLoadFields("Require Seal Check");',
  },
  stdRecordGet: {
    name: 'Location.Get(LocationCode)',
    purpose: 'Fetch Location record by Primary Key',
    object: 'AL Built-in Method · System',
    badge: 'AL Built-in',
    kind: 'std',
    summary: 'Retrieves a single record by Primary Key (Code). Wrapped in if so it returns Boolean instead of throwing.',
    inputs: [
      { name: 'LocationCode', type: 'Code[10]', isVar: false, note: 'Primary Key for Location (Table 14)' },
    ],
    outputs: [
      { name: 'Return', type: 'Boolean', note: 'true if record exists' },
    ],
    sideEffects: ['Executes 1 SELECT ... WHERE Code = @LocationCode'],
    cfg: [
      { type: 'start', text: 'Location.Get(LocationCode)' },
      {
        type: 'decision',
        text: 'Record exists in DB?',
        yesBranch: [
          { type: 'exit', text: 'Load record & return true' },
          { type: 'end', text: 'true' },
        ],
        noBranch: [
          { type: 'exit', text: 'Return false' },
          { type: 'end', text: 'false' },
        ],
      },
    ],
    alCode: '// AL Built-in\nif Location.Get(LocationCode) then\n    exit(Location."Require Seal Check");',
  },
  stdOnInsertTrigger: {
    name: 'Table 7322 · OnInsert()',
    purpose: 'Run standard logic on Posted Header insert',
    object: 'Base App · Posted Whse. Shipment Header',
    badge: 'AL Built-in',
    kind: 'std',
    summary: 'Standard table trigger executed when Insert(true) runs on Posted Whse. Shipment Header.',
    inputs: [
      { name: 'Rec', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Record containing Seal No.' },
    ],
    outputs: [
      { name: 'Row Saved', type: 'DB Commit (deferred)', note: 'Shares transaction with Codeunit 5763' },
    ],
    sideEffects: ['Inserts row into Table 7322'],
    cfg: [
      { type: 'start', text: 'Trigger OnInsert()' },
      { type: 'process', text: 'Run Microsoft standard logic' },
      { type: 'end', text: 'Insert complete' },
    ],
    alCode: '// Base App Trigger\n// Invoked by PostedWhseShptHeader.Insert(true);',
  },
}

const DEFAULT_BUNDLE = Object.freeze({
  task: TASK,
  step1_business: STEP1_BUSINESS,
  step1b_schema: STEP1B_SCHEMA,
  step2_4_5_flows: { flows: FLOWS, functions: FUNCTIONS },
})

/** Returns a deep, mutable copy of the default review bundle. */
export function createDefaultBundle () {
  return structuredClone(DEFAULT_BUNDLE)
}
