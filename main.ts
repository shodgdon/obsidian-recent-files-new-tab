import {
	App,
	ItemView,
	Plugin,
	PluginSettingTab,
	Setting,
	TFile,
	WorkspaceLeaf,
	moment,
} from "obsidian";

const VIEW_TYPE_RECENT = "recent-files-view";

interface RecentFilesSettings {
	fileCount: number;
}

const DEFAULT_SETTINGS: RecentFilesSettings = {
	fileCount: 10,
};

export default class RecentFilesNewTabPlugin extends Plugin {
	settings: RecentFilesSettings = DEFAULT_SETTINGS;

	async onload() {
		await this.loadSettings();

		this.registerView(VIEW_TYPE_RECENT, (leaf) => new RecentFilesView(leaf, this));

		this.addSettingTab(new RecentFilesSettingTab(this.app, this));

		// Intercept new empty tabs and replace with our view
		this.app.workspace.onLayoutReady(() => {
			const existingLeaves = new WeakSet<WorkspaceLeaf>();
			this.app.workspace.iterateAllLeaves((leaf) => {
				existingLeaves.add(leaf);
			});

			// Replace any empty tabs that exist on startup
			this.app.workspace.iterateAllLeaves((leaf) => {
				if (!leaf.view || leaf.view.getViewType() === "empty") {
					leaf.setViewState({ type: VIEW_TYPE_RECENT, active: false });
				}
			});

			this.registerEvent(
				this.app.workspace.on("layout-change", () => {
					this.app.workspace.iterateAllLeaves((leaf) => {
						if (!existingLeaves.has(leaf)) {
							existingLeaves.add(leaf);
							if (!leaf.view || leaf.view.getViewType() === "empty") {
								leaf.setViewState({
									type: VIEW_TYPE_RECENT,
									active: true,
								});
							}
						}
					});
				})
			);
		});

		// Also listen for file changes to refresh any open recent-files views
		this.registerEvent(
			this.app.vault.on("modify", () => {
				this.refreshViews();
			})
		);
		this.registerEvent(
			this.app.vault.on("create", () => {
				this.refreshViews();
			})
		);
		this.registerEvent(
			this.app.vault.on("delete", () => {
				this.refreshViews();
			})
		);
		this.registerEvent(
			this.app.vault.on("rename", () => {
				this.refreshViews();
			})
		);
	}

	onunload() {
		this.app.workspace.detachLeavesOfType(VIEW_TYPE_RECENT);
	}

	refreshViews() {
		this.app.workspace.getLeavesOfType(VIEW_TYPE_RECENT).forEach((leaf) => {
			if (leaf.view instanceof RecentFilesView) {
				leaf.view.renderContent();
			}
		});
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.refreshViews();
	}
}

class RecentFilesView extends ItemView {
	plugin: RecentFilesNewTabPlugin;

	constructor(leaf: WorkspaceLeaf, plugin: RecentFilesNewTabPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_RECENT;
	}

	getDisplayText(): string {
		return "Recent Files";
	}

	getIcon(): string {
		return "clock";
	}

	async onOpen() {
		this.renderContent();
	}

	renderContent() {
		const container = this.containerEl.children[1] as HTMLElement;
		container.empty();
		container.addClass("recent-files-container");

		const wrapper = container.createDiv({ cls: "recent-files-wrapper" });

		const header = wrapper.createDiv({ cls: "recent-files-header" });
		header.createEl("h2", { text: "Recent Files", cls: "recent-files-title" });

		const listEl = wrapper.createDiv({ cls: "recent-files-list" });

		const files = this.getRecentFiles();

		if (files.length === 0) {
			listEl.createDiv({
				text: "No recent files found.",
				cls: "recent-files-empty",
			});
			return;
		}

		for (const file of files) {
			const row = listEl.createDiv({ cls: "recent-files-row" });
			row.addEventListener("click", () => {
				this.leaf.openFile(file);
			});

			// File name row
			const nameEl = row.createDiv({ cls: "recent-files-name" });
			const basename = file.basename;
			nameEl.setText(basename);

			// Metadata row: path left, modified time right
			const metaEl = row.createDiv({ cls: "recent-files-meta" });

			const timeEl = metaEl.createSpan({ cls: "recent-files-time" });
			timeEl.setText(moment(file.stat.mtime).fromNow());

			const pathEl = metaEl.createSpan({ cls: "recent-files-path" });
			// Format folder path: nothing for root, folder name only for top-level,
			// "folder/sub" only when nested deeper
			const folderPath = file.parent ? file.parent.path : "";
			pathEl.setText(folderPath === "/" ? "" : folderPath);
		}
	}

	getRecentFiles(): TFile[] {
		const files = this.app.vault.getMarkdownFiles();
		files.sort((a, b) => b.stat.mtime - a.stat.mtime);
		return files.slice(0, this.plugin.settings.fileCount);
	}
}

class RecentFilesSettingTab extends PluginSettingTab {
	plugin: RecentFilesNewTabPlugin;

	constructor(app: App, plugin: RecentFilesNewTabPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Number of recent files")
			.setDesc("How many recently modified files to show on the new tab page.")
			.addDropdown((dropdown) => {
				for (let i = 1; i <= 20; i++) {
					dropdown.addOption(String(i), String(i));
				}
				dropdown.setValue(String(this.plugin.settings.fileCount));
				dropdown.onChange(async (value) => {
					this.plugin.settings.fileCount = parseInt(value);
					await this.plugin.saveSettings();
				});
			});
	}
}
