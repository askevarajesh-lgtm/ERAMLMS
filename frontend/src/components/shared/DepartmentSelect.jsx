import React from 'react';
import { CheckboxGroup, Checkbox, Wrap, WrapItem } from '@chakra-ui/react';
import { Select as AntSelect } from 'antd';
import { DEPARTMENTS } from '../../constants/departments';

/**
 * DepartmentSelect — single or multi-select backed by the global DEPARTMENTS enum.
 *
 * Single-select (default):
 *   <DepartmentSelect name="department" value={val} onChange={handler} includeAll />
 *   onChange receives a synthetic event { target: { name, value } }.
 *
 * Multi-select (isMulti):
 *   <DepartmentSelect isMulti value={arrayOfNames} onChange={setArrayOfNames} />
 *   onChange receives a string[] of selected department names.
 */
const DepartmentSelect = ({
  value,
  onChange,
  includeAll = false,
  isMulti = false,
  name,
  placeholder,
  ...rest
}) => {
  if (isMulti) {
    return (
      <CheckboxGroup value={value} onChange={onChange}>
        <Wrap spacing={4} {...rest}>
          {DEPARTMENTS.map(dept => (
            <WrapItem key={dept}>
              <Checkbox value={dept}>{dept}</Checkbox>
            </WrapItem>
          ))}
        </Wrap>
      </CheckboxGroup>
    );
  }

  const options = [
    ...(includeAll ? [{ value: 'All', label: 'All Departments' }] : []),
    ...DEPARTMENTS.map(dept => ({ value: dept, label: dept })),
  ];

  return (
    <AntSelect
      showSearch
      optionFilterProp="label"
      style={{ width: '100%' }}
      placeholder={placeholder || (includeAll ? 'All Departments' : 'Select Department')}
      value={value || undefined}
      onChange={(val) => onChange?.({ target: { name, value: val ?? '' } })}
      options={options}
    />
  );
};

export default DepartmentSelect;
