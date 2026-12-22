/**
 * Default sample review bundle for the AL Task Review Studio.
 *
 * Shape (4 top-level keys, order matches the UI):
 *  - task             → banner metadata + stable `taskId` and `revision`
 *  - step1_business   → Step 1: business flowchart (nodes / edges)
 *  - step1_scope      → Step 2: scope mindmap (Table / Page / Event / Codeunit / Permission + codeChanges)
 *  - step2_4_5_flows  → Steps 3–5: main-flow sequence diagram + function catalog (I/O + code flow graph)
 *
 * Never mutate these constants directly: use createDefaultBundle() to get a fresh copy.
 */

const TASK = {
  taskId: 'BC-WHSE-SEAL-001',
  revision: 'sample-v1',
  badge: 'Sample AL Task',
  meta: 'Codeunit 5763 · Table 7320 → 7322',
  title: 'Require Seal No. when posting Warehouse Shipment & copy to Posted Header',
}

const STEP1_BUSINESS = {
  title: 'Business Flow',
  subtitle: 'Confirm acceptance criteria before inspecting technical details',
  diagramType: 'Flowchart',
  nodes: [
    { id: 'start', type: 'start', label: 'Warehouse user clicks Post', sub: 'Warehouse Shipment' },
    { id: 'c1', type: 'decision', label: 'Location requires seal check?', sub: 'Location."Require Seal Check"' },
    { id: 'c2', type: 'decision', label: 'Seal No. entered?', sub: 'Warehouse Shipment Header."Seal No."' },
    { id: 'err', type: 'error', label: 'Error & Block Posting', sub: 'Transaction rolled back; no Posted Header created' },
    { id: 'posted', type: 'success', label: 'Posted shipment created with source Seal No.', sub: 'Posted Whse. Shipment Header (7322)' },
  ],
  edges: [
    { from: 'start', to: 'c1' },
    { from: 'c1', to: 'posted', label: 'No (Seal No. optional)', style: 'success' },
    { from: 'c1', to: 'c2', label: 'Yes' },
    { from: 'c2', to: 'err', label: 'Missing', style: 'error' },
    { from: 'c2', to: 'posted', label: 'Present', style: 'success' },
  ],
}

const STEP1_SCOPE = {
  title: 'Scope',
  diagramType: 'Mindmap',
  root: 'Seal No. on Whse. Shipment',
  groups: [
    {
      type: 'table',
      items: [
        {
          name: 'Location (14)',
          status: 'modified',
          file: 'src/tableext/LocationExt.TableExt.al',
          summary: 'TableExtension 50100 "Seal Location Ext" extends Location.',
          fields: [
            { name: 'Require Seal Check', dataType: 'Boolean', isNew: true },
          ],
          codeChanges: [
            'tableextension 50100 "Seal Location Ext" extends Location',
            '{',
            '    fields',
            '    {',
            '+        field(50100; "Require Seal Check"; Boolean)',
            '+        {',
            '+            Caption = \'Require Seal Check\';',
            '+            DataClassification = CustomerContent;',
            '+        }',
            '    }',
            '}',
          ].join('\n'),
        },
        {
          name: 'Whse. Shpt. Hdr (7320)',
          status: 'modified',
          file: 'src/tableext/WhseShptHeaderExt.TableExt.al',
          summary: 'TableExtension 50101 "Seal Whse. Shpt. Hdr Ext" extends "Warehouse Shipment Header".',
          fields: [
            { name: 'Seal No.', dataType: 'Code[30]', isNew: true },
          ],
          codeChanges: [
            'tableextension 50101 "Seal Whse. Shpt. Hdr Ext" extends "Warehouse Shipment Header"',
            '{',
            '    fields',
            '    {',
            '+        field(50100; "Seal No."; Code[30])',
            '+        {',
            '+            Caption = \'Seal No.\';',
            '+            DataClassification = CustomerContent;',
            '+        }',
            '    }',
            '}',
          ].join('\n'),
        },
        {
          name: 'Posted Shpt. Hdr (7322)',
          status: 'modified',
          file: 'src/tableext/PostedWhseShptHdrExt.TableExt.al',
          summary: 'TableExtension 50102 "Seal Posted Whse. Shpt Ext" extends "Posted Whse. Shipment Header".',
          fields: [
            { name: 'Seal No.', dataType: 'Code[30]', isNew: true },
          ],
          codeChanges: [
            'tableextension 50102 "Seal Posted Whse. Shpt Ext" extends "Posted Whse. Shipment Header"',
            '{',
            '    fields',
            '    {',
            '+        field(50100; "Seal No."; Code[30])',
            '+        {',
            '+            Caption = \'Seal No.\';',
            '+            DataClassification = CustomerContent;',
            '+            Editable = false;',
            '+        }',
            '    }',
            '}',
          ].join('\n'),
        },
      ],
    },
    {
      type: 'page',
      items: [
        {
          name: 'Location Card (5703)',
          status: 'modified',
          file: 'src/pageext/LocationCardExt.PageExt.al',
          summary: 'PageExtension 50100 "Seal Location Card Ext" extends "Location Card".',
          fields: [
            { name: 'Require Seal Check', change: 'addlast(Warehouse)', isNew: true },
          ],
          codeChanges: [
            'pageextension 50100 "Seal Location Card Ext" extends "Location Card"',
            '{',
            '    layout',
            '    {',
            '        addlast(Warehouse)',
            '        {',
            '+            field("Require Seal Check"; Rec."Require Seal Check")',
            '+            {',
            '+                ApplicationArea = Warehouse;',
            '+                ToolTip = \'Requires Seal No. when posting Warehouse Shipment.\';',
            '+            }',
            '        }',
            '    }',
            '}',
          ].join('\n'),
        },
        {
          name: 'Whse. Shipment (7335)',
          status: 'modified',
          file: 'src/pageext/WhseShipmentExt.PageExt.al',
          summary: 'PageExtension 50101 "Seal Whse. Shipment Ext" extends "Warehouse Shipment".',
          fields: [
            { name: 'Seal No.', change: 'addafter("Shipping Agent")', isNew: true },
          ],
          codeChanges: [
            'pageextension 50101 "Seal Whse. Shipment Ext" extends "Warehouse Shipment"',
            '{',
            '    layout',
            '    {',
            '        addafter("Shipping Agent")',
            '        {',
            '+            field("Seal No."; Rec."Seal No.")',
            '+            {',
            '+                ApplicationArea = Warehouse;',
            '+                ToolTip = \'Specifies the container seal number.\';',
            '+            }',
            '        }',
            '    }',
            '}',
          ].join('\n'),
        },
        {
          name: 'Posted Whse. Shpt (7340)',
          status: 'modified',
          file: 'src/pageext/PostedWhseShptExt.PageExt.al',
          summary: 'PageExtension 50102 "Seal Posted Whse. Shpt Ext" extends "Posted Whse. Shipment".',
          fields: [
            { name: 'Seal No.', change: 'addlast(Shipping) · Editable = false', isNew: true },
          ],
          codeChanges: [
            'pageextension 50102 "Seal Posted Whse. Shpt Ext" extends "Posted Whse. Shipment"',
            '{',
            '    layout',
            '    {',
            '        addlast(Shipping)',
            '        {',
            '+            field("Seal No."; Rec."Seal No.")',
            '+            {',
            '+                ApplicationArea = Warehouse;',
            '+                Editable = false;',
            '+            }',
            '        }',
            '    }',
            '}',
          ].join('\n'),
        },
      ],
    },
    {
      type: 'event',
      items: [
        {
          name: 'HandleBeforePostedWhseShptHeaderInsert',
          status: 'added',
          file: 'src/codeunit/WhseShptEventSub.Codeunit.al',
          eventName: 'OnBeforePostedWhseShptHeaderInsert',
          summary: 'Publisher: Codeunit 5763 ("Whse.-Post Shipment"). Validates Seal No. and copies to var PostedWhseShptHeader before Base App Insert.',
          codeChanges: [
            '@@ -1,4 +1,9 @@',
            '+[EventSubscriber(ObjectType::Codeunit, Codeunit::"Whse.-Post Shipment", \'OnBeforePostedWhseShptHeaderInsert\', \'\', false, false)]',
            '+local procedure HandleBeforePostedWhseShptHeaderInsert(',
            '+    var PostedWhseShptHeader: Record "Posted Whse. Shipment Header";',
            '+    WhseShptHeader: Record "Warehouse Shipment Header")',
            '+begin',
            '+    ValidateSealNo(WhseShptHeader);',
            '+    CopyCustomFieldsToPosted(WhseShptHeader, PostedWhseShptHeader);',
            '+end;',
          ].join('\n'),
        },
      ],
    },
    {
      type: 'codeunit',
      items: [
        {
          name: 'WhseShpt EventSub',
          status: 'added',
          file: 'src/codeunit/WhseShptEventSub.Codeunit.al',
          summary: 'Codeunit 50100: listens to CU 5763 OnBeforePostedWhseShptHeaderInsert, calls ValidateSealNo and CopyCustomFieldsToPosted (no Commit).',
          codeChanges: [
            '+codeunit 50100 "WhseShpt EventSub"',
            '+{',
            '+    local procedure ValidateSealNo(WhseShptHeader: Record "Warehouse Shipment Header")',
            '+    var',
            '+        SetupHelper: Codeunit "Setup Helper";',
            '+    begin',
            '+        if not SetupHelper.IsSealCheckEnabled(WhseShptHeader."Location Code") then',
            '+            exit;',
            '+',
            '+        WhseShptHeader.TestField("Seal No.");',
            '+    end;',
            '+',
            '+    local procedure CopyCustomFieldsToPosted(',
            '+        WhseShptHeader: Record "Warehouse Shipment Header";',
            '+        var PostedWhseShptHeader: Record "Posted Whse. Shipment Header")',
            '+    begin',
            '+        PostedWhseShptHeader."Seal No." := WhseShptHeader."Seal No.";',
            '+    end;',
            '+}',
          ].join('\n'),
        },
        {
          name: 'Setup Helper',
          status: 'modified',
          file: 'src/codeunit/SetupHelper.Codeunit.al',
          summary: 'Codeunit 50101: exposes IsSealCheckEnabled reading Location."Require Seal Check" via SetLoadFields + Get.',
          codeChanges: [
            '@@ -10,4 +10,16 @@ codeunit 50101 "Setup Helper"',
            '+    procedure IsSealCheckEnabled(LocationCode: Code[10]): Boolean',
            '+    var',
            '+        Location: Record Location;',
            '+    begin',
            '+        if LocationCode = \'\' then',
            '+            exit(false);',
            '+',
            '+        Location.SetLoadFields("Require Seal Check");',
            '+        if Location.Get(LocationCode) then',
            '+            exit(Location."Require Seal Check");',
            '+',
            '+        exit(false);',
            '+    end;',
          ].join('\n'),
        },
      ],
    },
    {
      type: 'permission',
      items: [
        {
          name: 'WhseShpt Seal PermSet',
          status: 'added',
          file: 'src/permissions/WhseShptSeal.PermissionSet.al',
          summary: 'PermissionSet 50100: grants Execute on Codeunit 50100 and read/modify rights for affected Warehouse tables.',
          changes: [
            'X Codeunit "WhseShpt EventSub"',
            'R TableData Location',
            'RM TableData "Warehouse Shipment Header"',
            'RIM TableData "Posted Whse. Shipment Header"',
          ],
          codeChanges: [
            '+permissionset 50100 "WhseShpt Seal PermSet"',
            '+{',
            '+    Assignable = true;',
            '+    Caption = \'Whse. Shipment Seal Tracking\';',
            '+',
            '+    Permissions =',
            '+        codeunit "WhseShpt EventSub" = X,',
            '+        tabledata Location = R,',
            '+        tabledata "Warehouse Shipment Header" = RM,',
            '+        tabledata "Posted Whse. Shipment Header" = RIM;',
            '+}',
          ].join('\n'),
        },
      ],
    },
  ],
}

const FLOWS = [
  {
    id: 'post_whse_shpt',
    tabLabel: 'Post Warehouse Shipment',
    description: 'Validate Seal No. and copy to var PostedWhseShptHeader in memory inside the same CU 5763 subscriber before Base App inserts.',
    participants: [
      { id: 'page', name: 'Whse. Shipment', sub: 'Page 7335', kind: 'std_page' },
      { id: 'cu5763', name: 'Whse.-Post Shipment', sub: 'Codeunit 5763', kind: 'std_codeunit' },
      { id: 'sub', name: 'WhseShpt EventSub', sub: 'Codeunit 50100', kind: 'custom_codeunit' },
    ],
    messages: [
      {
        id: 'postAction',
        from: 0,
        to: 1,
        label: 'Post Warehouse Shipment',
        fnId: 'postTrigger',
        kind: 'std',
        note: 'Base App posting entry. Verify exact call path in target BC symbols (CU 5763 TableNo is Warehouse Shipment Line).',
      },
      {
        id: 'eventSub',
        from: 1,
        to: 2,
        label: 'OnBeforePostedWhseShptHeaderInsert',
        fnId: 'handleBeforePostedInsert',
        kind: 'event',
        note: 'CU 5763 event hook: validates Seal No. first, then copies to var PostedWhseShptHeader if valid.',
      },
      {
        id: 'callValidateSeal',
        from: 2,
        to: 2,
        label: 'ValidateSealNo(WhseShptHeader)',
        fnId: 'validateSealNo',
        kind: 'new',
        note: 'Blocks posting and rolls back if Location requires seal check and Seal No. is blank.',
      },
      {
        id: 'callCopyFields',
        from: 2,
        to: 2,
        label: 'CopyCustomFieldsToPosted(Src, var Dst)',
        fnId: 'copyCustomFields',
        kind: 'new',
        note: 'Runs only after validation passes; mutates var PostedWhseShptHeader in memory (no Insert/Modify).',
      },
      {
        id: 'baseInsert',
        from: 1,
        to: 1,
        label: 'Base App inserts Posted Whse. Shpt. Header',
        fnId: 'baseAppInsert',
        kind: 'std',
        note: 'Standard CU 5763 writes Table 7322 inside the original posting transaction.',
      },
    ],
  },
]

const FUNCTIONS = {
  postTrigger: {
    name: 'Post Warehouse Shipment (Base App)',
    purpose: 'Invoke standard Warehouse Shipment posting routine',
    kind: 'std',
    inputs: [
      { name: 'WhseShptLine', type: 'Record "Warehouse Shipment Line"', isVar: false, note: 'CU 5763 TableNo is Warehouse Shipment Line' },
    ],
    outputs: [
      { name: 'Posting Flow', type: 'Base App CU 5763', note: 'Verify exact entry call against target BC symbols' },
    ],
    cfg: [
      { type: 'start', text: 'User clicks Post (Ship / Ship & Invoice)' },
      { type: 'process', text: 'Base App invokes posting pipeline (CU 5763)', fnId: 'handleBeforePostedInsert' },
      { type: 'end', text: 'Posting transaction managed by Base App' },
    ],
    alCode: '// Base Application - Page 7335 → Codeunit 5763 ("Whse.-Post Shipment")\n// CU 5763 TableNo is "Warehouse Shipment Line".\n// Verify exact invocation signature against target BC symbols.',
  },
  handleBeforePostedInsert: {
    name: 'HandleBeforePostedWhseShptHeaderInsert',
    purpose: 'Validate & copy Seal No. before Posted Header Insert',
    kind: 'event',
    inputs: [
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Target record mutated in memory before Insert' },
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Read-only source header' },
    ],
    outputs: [
      { name: 'PostedWhseShptHeader."Seal No."', type: 'Code[30] (var mutated)', note: 'Populated in memory before Base App Insert' },
      { name: 'Validation Error', type: 'Error / Rollback', note: 'Blocks posting if ValidateSealNo throws' },
    ],
    cfg: [
      { type: 'start', text: 'OnBeforePostedWhseShptHeaderInsert' },
      { type: 'process', text: 'ValidateSealNo(WhseShptHeader)', fnId: 'validateSealNo' },
      { type: 'process', text: 'CopyCustomFieldsToPosted(WhseShptHeader, PostedWhseShptHeader)', fnId: 'copyCustomFields' },
      { type: 'end', text: 'Return control to CU 5763 for Base App Insert' },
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
  validateSealNo: {
    name: 'ValidateSealNo',
    purpose: 'Block posting if Seal No. is required but missing',
    kind: 'new',
    inputs: [
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Passed by value to preserve filters/state' },
    ],
    outputs: [
      { name: 'Void / Error', type: 'Validation', note: 'Throws Error if Require Seal Check is enabled and Seal No. is blank' },
    ],
    cfg: [
      { type: 'start', text: 'Start ValidateSealNo(WhseShptHeader)' },
      {
        type: 'decision',
        text: 'Does location require seal check?',
        fnId: 'isSealCheckEnabled',
        noBranch: [
          { type: 'exit', text: 'Exit (skip seal check)' },
        ],
        yesBranch: [
          {
            type: 'decision',
            text: 'Is Seal No. empty?',
            yesBranch: [
              { type: 'error', text: 'TestField("Seal No.") — Error & Rollback', fnId: 'stdTestField' },
            ],
            noBranch: [],
          },
        ],
      },
      { type: 'end', text: 'Valid — continue to copy' },
    ],
    alCode: [
      'local procedure ValidateSealNo(WhseShptHeader: Record "Warehouse Shipment Header")',
      'var',
      '    SetupHelper: Codeunit "Setup Helper";',
      'begin',
      '    if not SetupHelper.IsSealCheckEnabled(WhseShptHeader."Location Code") then',
      '        exit;',
      '',
      '    WhseShptHeader.TestField("Seal No.");',
      'end;',
    ].join('\n'),
  },
  isSealCheckEnabled: {
    name: 'SetupHelper.IsSealCheckEnabled',
    purpose: 'Check if location enables seal tracking',
    kind: 'helper',
    inputs: [
      { name: 'LocationCode', type: 'Code[10]', isVar: false, note: 'Location code from shipment header' },
    ],
    outputs: [
      { name: 'Return', type: 'Boolean', note: 'true when Location."Require Seal Check" is enabled' },
    ],
    cfg: [
      { type: 'start', text: 'Start IsSealCheckEnabled(LocationCode)' },
      {
        type: 'decision',
        text: 'Is Location Code empty?',
        yesBranch: [
          { type: 'exit', text: 'exit(false)' },
        ],
        noBranch: [
          { type: 'process', text: 'Location.SetLoadFields("Require Seal Check")', fnId: 'stdSetLoadFields' },
          {
            type: 'decision',
            text: 'Location found by PK?',
            fnId: 'stdRecordGet',
            yesBranch: [
              { type: 'exit', text: 'exit(Location."Require Seal Check")' },
            ],
            noBranch: [
              { type: 'exit', text: 'exit(false)' },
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
    purpose: 'Copy Seal No. into var Posted Header in memory',
    kind: 'new',
    inputs: [
      { name: 'WhseShptHeader', type: 'Record "Warehouse Shipment Header"', isVar: false, note: 'Source record (read-only)' },
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Target record mutated in memory' },
    ],
    outputs: [
      { name: 'PostedWhseShptHeader."Seal No."', type: 'Code[30] (var mutated)', note: 'Assigned in memory; Base App inserts later' },
    ],
    cfg: [
      { type: 'start', text: 'Start CopyCustomFieldsToPosted(Src, var Dst)' },
      { type: 'process', text: 'Dst."Seal No." := Src."Seal No."' },
      { type: 'end', text: 'Done — no Insert/Modify called' },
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
  baseAppInsert: {
    name: 'Base App · PostedWhseShptHeader.Insert(true)',
    purpose: 'Persist Posted Whse. Shipment Header inside posting transaction',
    kind: 'std',
    inputs: [
      { name: 'PostedWhseShptHeader', type: 'Record "Posted Whse. Shipment Header"', isVar: true, note: 'Includes Seal No. assigned by subscriber' },
    ],
    outputs: [
      { name: 'Table 7322 Row', type: 'DB Insert', note: 'Written inside the original CU 5763 posting transaction' },
    ],
    cfg: [
      { type: 'start', text: 'Receive var PostedWhseShptHeader' },
      { type: 'process', text: 'Base App writes row to Table 7322' },
      { type: 'end', text: 'Posted shipment header created' },
    ],
    alCode: '// Base Application - Codeunit 5763\nOnBeforePostedWhseShptHeaderInsert(PostedWhseShptHeader, WhseShptHeader);\nPostedWhseShptHeader.Insert(true);',
  },
  stdTestField: {
    name: 'Record.TestField("Seal No.")',
    purpose: 'Throw standard error if Seal No. is blank',
    kind: 'std',
    inputs: [
      { name: 'Field', type: 'Code[30] ("Seal No.")', isVar: false, note: 'Field on Warehouse Shipment Header' },
    ],
    outputs: [
      { name: 'Void / Error', type: 'Assertion', note: 'Throws standard error and rolls back transaction if blank' },
    ],
    cfg: [
      { type: 'start', text: 'TestField("Seal No.")' },
      {
        type: 'decision',
        text: 'Is value blank?',
        yesBranch: [
          { type: 'error', text: 'Runtime Error & Rollback' },
        ],
        noBranch: [],
      },
      { type: 'end', text: 'Valid' },
    ],
    alCode: '// AL Built-in\nWhseShptHeader.TestField("Seal No.");',
  },
  stdSetLoadFields: {
    name: 'Location.SetLoadFields(...)',
    purpose: 'Load only Require Seal Check from SQL',
    kind: 'std',
    inputs: [
      { name: 'FieldList', type: '"Require Seal Check"', isVar: false, note: 'Minimal column list' },
    ],
    outputs: [
      { name: 'Query Hint', type: 'Void', note: 'Applied to the next Get/Find call' },
    ],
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
    kind: 'std',
    inputs: [
      { name: 'LocationCode', type: 'Code[10]', isVar: false, note: 'Primary Key for Location (Table 14)' },
    ],
    outputs: [
      { name: 'Return', type: 'Boolean', note: 'true if record exists' },
    ],
    cfg: [
      { type: 'start', text: 'Location.Get(LocationCode)' },
      {
        type: 'decision',
        text: 'Record exists in DB?',
        yesBranch: [
          { type: 'exit', text: 'Load record & return true' },
        ],
        noBranch: [
          { type: 'exit', text: 'Return false' },
        ],
      },
    ],
    alCode: '// AL Built-in\nif Location.Get(LocationCode) then\n    exit(Location."Require Seal Check");',
  },
}

const DEFAULT_BUNDLE = Object.freeze({
  task: TASK,
  step1_business: STEP1_BUSINESS,
  step1_scope: STEP1_SCOPE,
  step2_4_5_flows: { flows: FLOWS, functions: FUNCTIONS },
})

/** Returns a deep, mutable copy of the default review bundle. */
export function createDefaultBundle () {
  return structuredClone(DEFAULT_BUNDLE)
}
