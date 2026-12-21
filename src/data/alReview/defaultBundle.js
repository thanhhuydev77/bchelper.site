/**
 * Default sample review bundle for the AL Task Review Studio.
 *
 * Shape (4 top-level keys, any subset can be imported):
 *  - task             → banner metadata
 *  - step1_scope      → scope mindmap (touched Table / Page / Event / Codeunit / Permission)
 *  - step1_business   → business flowchart (nodes / edges)
 *  - step2_4_5_flows  → sequence flows + function catalog (I/O + code flow graph)
 *
 * Never mutate these constants directly: use createDefaultBundle() to get a fresh copy.
 */

const TASK = {
  badge: 'Sample AL Task',
  meta: 'Codeunit 5763 · Table 7320 → 7322',
  title: 'Require Seal No. when posting Warehouse Shipment & copy to Posted Header',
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
          name: 'Whse.-Post Shipment (5763)',
          status: 'modified',
          file: 'src/codeunit/WhseShptEventSub.Codeunit.al',
          eventName: 'OnBeforePostedWhseShptHeaderInsert',
          summary: 'Subscribe để kiểm tra Seal No. bắt buộc và copy sang Posted Whse. Shipment Header trước khi Insert.',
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
          summary: 'Codeunit mới lắng nghe event trên CU 5763, gọi ValidateSealNo và CopyCustomFieldsToPosted (không Commit).',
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
          summary: 'Cung cấp helper IsSealCheckEnabled đọc cờ Require Seal Check từ Location bằng SetLoadFields + Get.',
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
          summary: 'Cấp quyền Execute cho Codeunit mới và kế thừa quyền đọc/ghi field extension trên Table 14, 7320, 7322.',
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

const FLOWS = [
  {
    id: 'validate',
    tabLabel: 'Flow A · Validate Before Post',
    description: 'Ensure Seal No. is populated before Codeunit 5763 inserts the posted shipment header.',
    participants: [
      { id: 'page', name: 'Whse. Shipment', sub: 'Page 7335', kind: 'std_page' },
      { id: 'cu5763', name: 'Whse.-Post Shipment', sub: 'Codeunit 5763', kind: 'std_codeunit' },
      { id: 'sub', name: 'WhseShpt EventSub', sub: 'Custom Codeunit', kind: 'custom_codeunit' },
    ],
    messages: [
      {
        id: 'onBeforeInsertValidate',
        step: '1',
        from: 0,
        to: 1,
        label: 'Post (Ship / Ship & Invoice)',
        fnId: 'postTrigger',
        kind: 'std',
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
    ],
  },
  {
    id: 'copy',
    tabLabel: 'Flow B · Copy to Posted Header',
    description: 'Copy Seal No. from Warehouse Shipment Header to Posted Whse. Shipment Header before Insert.',
    participants: [
      { id: 'cu5763', name: 'Whse.-Post Shipment', sub: 'Codeunit 5763', kind: 'std_codeunit' },
      { id: 'sub', name: 'WhseShpt EventSub', sub: 'Custom Codeunit', kind: 'custom_codeunit' },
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
        to: 1,
        label: 'CopyCustomFieldsToPosted(Src, var Dst)',
        fnId: 'copyCustomFields',
        kind: 'new',
        note: 'Assigns custom field only; no Modify/Insert call.',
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
    kind: 'std',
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
    kind: 'std',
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
  step1_scope: STEP1_SCOPE,
  step1_business: STEP1_BUSINESS,
  step2_4_5_flows: { flows: FLOWS, functions: FUNCTIONS },
})

/** Returns a deep, mutable copy of the default review bundle. */
export function createDefaultBundle () {
  return structuredClone(DEFAULT_BUNDLE)
}
