import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { Button, Flex, Segmented, Tooltip } from 'antd'
import { usePreferences, type Language } from '../i18n/preferences'

/** Language switch (EN/ID) and light/dark toggle, used in the header and on the login page. */
export function PreferenceControls() {
  const { lang, setLang, dark, toggleDark, t } = usePreferences()
  return (
    <Flex align="center" gap={8}>
      <Segmented<Language>
        size="small"
        value={lang}
        onChange={setLang}
        aria-label={t.app.language}
        options={[
          { value: 'en', label: 'EN' },
          { value: 'id', label: 'ID' },
        ]}
      />
      <Tooltip title={dark ? t.app.lightMode : t.app.darkMode}>
        <Button
          type="text"
          icon={dark ? <SunOutlined /> : <MoonOutlined />}
          aria-label={dark ? t.app.lightMode : t.app.darkMode}
          onClick={toggleDark}
        />
      </Tooltip>
    </Flex>
  )
}
